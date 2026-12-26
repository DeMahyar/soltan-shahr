// Publish the website only. The development key and local saves never enter the worktree.
import { execFileSync } from 'node:child_process'
import { mkdtemp, cp, readFile, readdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'

const repo = 'DeMahyar/soltan-shahr'
const workspace = await mkdtemp(join(tmpdir(), 'soltan-pages-'))
const invoke = (binary, args, opts = {}) =>
  execFileSync(binary, args, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'inherit'], ...opts }).trim()
const git = (...args) =>
  invoke('git', ['-c', 'credential.helper=!gh auth git-credential', ...args], { cwd: workspace })
const endpoint = 'repos/' + repo + '/pages'
const pages = () => JSON.parse(invoke('gh', ['api', endpoint]))
const buildFiles = [
  'art',
  'game.css',
  'game.js',
  'sw.js',
  'small.png',
  'icon.png',
  'index.html',
  'manifest.webmanifest',
  'font-license.txt',
  'vazir.woff2',
  'crown.svg',
]
const signature = await readFile('dist/sw.js', 'utf8')
const url = 'https://demahyar.github.io/soltan-shahr/'
try {
  git('clone', '-q', '--depth', '1', '--branch', 'main', 'https://github.com/' + repo + '.git', '.')
  if ((await readdir(workspace)).includes('index.html')) {
    const old = await readFile(join(workspace, 'index.html'), 'utf8')
    if (!old.includes('<title>سلطان شهر</title>'))
      throw Error('There is already another website at this address.')
  }
  for (const file of buildFiles) await cp('dist/' + file, join(workspace, file), { recursive: true })
  await writeFile(join(workspace, '.nojekyll'), '')
  git('add', '--', ...buildFiles, '.nojekyll')
  if (git('diff', '--cached', '--name-only')) {
    git(
      '-c',
      'user.name=Soltan Shahr',
      '-c',
      'user.email=soltan-shahr@users.noreply.github.com',
      'commit',
      '-qm',
      'Publish tested Soltan Shahr web build',
    )
    git('push', 'origin', 'HEAD:main')
  }
  let page
  try {
    page = pages()
  } catch {
    page = JSON.parse(
      invoke('gh', ['api', endpoint, '-X', 'POST', '--input', '-'], {
        input: JSON.stringify({ source: { branch: 'main', path: '/' } }),
      }),
    )
  }
  if (
    page.source &&
    page.build_type !== 'workflow' &&
    (page.source.branch !== 'main' || page.source.path !== '/')
  )
    throw Error('Pages uses a different publication source.')
  for (let n = 0; n < 27; n++) {
    try {
      const [sw, index] = await Promise.all(
        ['sw.js', ''].map((path) =>
          fetch(url + path + '?check=' + Date.now(), { signal: AbortSignal.timeout(6000) }),
        ),
      )
      if (
        index.ok &&
        sw.ok &&
        (await index.text()).includes('<title>سلطان شهر</title>') &&
        (await sw.text()) === signature
      ) {
        console.log(url)
        process.exitCode = 0
        break
      }
    } catch {}
    if (n === 26) throw Error('GitHub accepted the update but the current build was not seen at ' + url)
    await wait(6000)
  }
} finally {
  await rm(workspace, { recursive: true })
}
