import type { RecallCardSource } from '@/lib/review/deck';

// Connection cards for the Git, GitHub and documentation track.

export default [
  {
    id: 'hashes-to-branches',
    lessons: ['git/foundations/objects-hashes', 'git/branching/branches-head'],
    prompt: 'Why is creating a branch in Git instant and nearly free, and what does that tell you about what a branch really is?',
    answer: [
      'Git stores every commit as an object named by the hash of its contents: a snapshot of the files plus its parent commit’s hash. Commits never change, because changing anything would change the hash.',
      'A branch is just a small file holding one commit hash, a movable label. Creating a branch writes 41 bytes; nothing is copied. HEAD says which branch you are on, and committing moves that branch’s label to the new commit.',
      'This explains several behaviours: deleting a branch deletes only the label (commits stay until garbage collection, which is why reflog can rescue them), and "detached HEAD" just means HEAD points at a commit directly instead of at a label.',
    ],
  },
  {
    id: 'rebase-shared-history',
    lessons: ['git/branching/merge-rebase', 'git/github/remotes'],
    prompt: 'Why is rebasing your own unpushed branch fine, but rebasing commits others have already pulled causes trouble?',
    answer: [
      'A merge adds a new commit and keeps all existing ones. A rebase replays your commits on top of another base, which creates new commits with new hashes; the old ones are abandoned.',
      'If nobody else has your old commits, nobody notices. But if teammates pulled them, their history still contains the old hashes. After you force-push the rebased version, their next pull sees two different versions of the same changes and produces duplicates and conflicts.',
      'So the rule follows from hashes being identities: rewrite only history that is yours alone. For shared branches, merge, or revert a bad commit with a new commit instead of rewriting.',
    ],
  },
  {
    id: 'reset-vs-revert',
    lessons: ['git/branching/undoing-changes', 'git/github/pull-requests'],
    prompt: 'A bad commit is already on main. Why do you use git revert there instead of git reset, and when is reset the right tool?',
    answer: [
      'git reset moves the branch label back to an earlier commit, so the bad commit disappears from the branch history. That rewrites history.',
      'On main, other people and CI have already built on that commit. Rewriting it forces everyone to repair their clones, and branch protection usually forbids force pushes anyway. git revert instead adds a new commit that undoes the change, so history only moves forward and the undo is visible and reviewable in a PR.',
      'Reset is for your own local work: unstaging files, or dropping commits you have not pushed. If you reset too far, the reflog still remembers where the branch was.',
    ],
  },
  {
    id: 'ci-protects-main',
    lessons: ['git/github/actions-ci', 'git/github/pull-requests', 'git/releases/semver-releases'],
    prompt: 'How do pull requests, CI checks and semantic versioning together keep a shared ML repository releasable?',
    answer: [
      'A pull request proposes a change and gives a place for review. CI (GitHub Actions) runs tests and linters on that change automatically, and branch protection blocks merging until they pass and a reviewer approves.',
      'So main stays in a state that works, which means any commit on main could be released. A release tags one such commit with a semantic version: MAJOR for breaking changes, MINOR for new features, PATCH for fixes.',
      'The version number then tells users what to expect from upgrading, and the changelog records why. Each piece depends on the previous one: no reliable versions without a reliably working main.',
    ],
  },
  {
    id: 'lfs-dvc-why',
    lessons: ['git/releases/ml-versioning', 'git/foundations/objects-hashes'],
    prompt: 'Why is committing a 2 GB dataset directly into Git a bad idea, and how do Git LFS and DVC avoid the problem with the same trick?',
    answer: [
      'Git keeps every version of every file forever, and every clone downloads that history. Commit a 2 GB dataset five times and every clone carries 10 GB, even to read one script.',
      'Git LFS and DVC store the big file elsewhere (an LFS server or cloud storage) and commit only a small pointer file containing the content’s hash. Git versions the pointer; the data is fetched only when needed.',
      'This reuses Git’s own idea, naming content by its hash, one level up: the pointer pins exactly which data version a commit used, so code and data stay in sync without bloating the repository.',
    ],
  },
] satisfies RecallCardSource[];
