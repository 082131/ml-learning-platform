import type { RecallCardSource } from '@/lib/review/deck';

// Connection cards for the Cloud for ML track.

export default [
  {
    id: 'spot-needs-checkpoints',
    lessons: ['cloud/compute/spot-checkpoints', 'cloud/compute/gpu-instances'],
    prompt: 'Spot GPUs can cost much less than on-demand ones. Why are checkpoints the condition for that saving to be real?',
    answer: [
      'Spot capacity is spare capacity the provider can take back with short notice. A training job on spot will be interrupted sometimes.',
      'Without checkpoints, every interruption restarts training from zero, and the hours already paid for are wasted. A long job can then cost more than on-demand.',
      'With regular checkpoints (model, optimizer state and data position) saved to durable storage, a new instance resumes from the last save and loses only the time since. Choose the checkpoint interval by balancing the time spent saving against the work at risk between saves.',
    ],
  },
  {
    id: 'iam-least-privilege-networking',
    lessons: ['cloud/foundations/iam-permissions', 'cloud/foundations/networking'],
    prompt: 'IAM and networking both control access. What different questions does each answer, and why do you need both for a training job?',
    answer: [
      'IAM answers "who may do what to which resource": this training role may read this bucket and write that one, nothing else. Least privilege keeps a leaked key or buggy script from doing wide damage.',
      'Networking answers "what can reach what": which subnets can talk, whether a machine has a public address, whether traffic to storage stays inside the provider’s network.',
      'They protect different layers. Open networking with tight IAM still exposes services to scanning; tight networking with broad IAM lets anything inside do anything. A training job typically sits in a private subnet with a role that can only read its data and write its outputs.',
    ],
  },
  {
    id: 'data-locality-egress',
    lessons: ['cloud/storage/moving-data', 'cloud/storage/object-storage-training', 'cloud/foundations/regions-zones'],
    prompt: 'Why should your training data and your GPUs be in the same region, and what do you pay if they are not?',
    answer: [
      'Each region is a separate set of data centres. Reading data within a region is fast and usually free; moving it across regions or out to the internet is slower and charged per gigabyte (egress).',
      'A training job may read the dataset many times. Streaming it from another region multiplies egress costs and adds latency, so the GPUs wait for data, and you pay for idle GPUs too.',
      'So copy the data once to the GPUs’ region, or pick the region where data already is. Then feed it efficiently: large sharded files, parallel reads and local disk caching keep expensive GPUs busy.',
    ],
  },
  {
    id: 'api-vs-own-gpu',
    lessons: ['cloud/managed/model-apis', 'cloud/compute/compute-options'],
    prompt: 'When is a hosted model API cheaper than running your own GPU, and what single number usually decides it?',
    answer: [
      'An API charges per token and costs nothing when idle. Your own GPU costs a fixed amount per hour whether it is busy or not.',
      'So the deciding number is utilisation: how much of each paid GPU hour actually serves requests. At low or bursty traffic most GPU hours are idle and the API wins. At steady high traffic the GPU’s per-token cost falls below the API’s price.',
      'Other factors shift the break-even: your engineering time to run serving, data privacy rules, and latency needs. A common path is starting on an API and moving to your own serving once volume is steady and known.',
    ],
  },
  {
    id: 'terraform-and-cost',
    lessons: ['cloud/operations/infrastructure-as-code', 'cloud/operations/cost-control'],
    prompt: 'How does infrastructure as code help with cost control, beyond making setup repeatable?',
    answer: [
      'With Terraform, every resource is declared in code. `terraform plan` shows exactly what will be created, changed or destroyed before anything happens, so expensive surprises can be caught in review.',
      'Code also makes tags consistent: every resource can carry owner, project and environment tags automatically, and cost reports and budgets group spending by those tags.',
      'Finally, what was created by code can be destroyed by code. Forgotten GPU instances and orphaned disks, the usual leaks, are far less likely when the whole environment is listed in one place and `terraform destroy` cleans it up.',
    ],
  },
] satisfies RecallCardSource[];
