import type { InterviewQuestion } from '@/lib/interview/types';

// Cloud for ML: asked in ML engineer, MLOps and ML platform loops, usually as "how would you run this on AWS or
// Google Cloud" follow-ups to a project deep dive, and as cost and infrastructure design rounds.
export const cloudQuestions: InterviewQuestion[] = [
  {
    id: 'cloud-gpu-sizing',
    role: 'cloud',
    kind: 'technical',
    level: 'core',
    topic: 'Choosing a GPU instance',
    prompt: 'You need to fine-tune an 8-billion-parameter model with LoRA in the cloud. How do you pick the instance?',
    answer: `I start with memory, because nothing else matters if the model does not fit. LoRA keeps the base weights frozen in 16-bit, about 2 bytes per parameter, so 8 billion parameters is 16 GB, and I add about 20% headroom for activations, adapters and optimizer state: roughly 19 GB. That rules out a 16 GB T4 and makes any 24 GB card a candidate, such as an L4 or A10G. With 4-bit QLoRA it would fit the T4, at some cost in speed.

Then I compare candidates by cost per run, not cost per hour. I run the real script for half an hour on each candidate, read the throughput, and extrapolate the full run. A 48 GB L40S at twice the hourly price can be cheaper per run if it is more than twice as fast, and it shortens the feedback loop.

Before committing I check two practical things. Quota: GPU families often have a vCPU quota of zero in new accounts, and increases take days, so I request them early. And availability: the newest GPUs are scarce in busy regions, so I keep a second instance type or region in the plan.

Finally, the capacity type. If the job checkpoints, spot capacity usually halves the price; I check that the expected time with interruptions still meets the deadline.`,
    covers: [
      'Memory estimate: parameters × bytes per parameter × headroom',
      'Cost per run from a short benchmark, not price per hour',
      'GPU quotas and regional availability',
      'Spot with checkpoints when the deadline allows',
    ],
    redFlags: ['Picking the cheapest hourly price without measuring speed', 'Not knowing roughly how much memory a model needs', 'Forgetting quotas until launch day'],
    followUps: ['What changes for full fine-tuning instead of LoRA?', 'The model needs 140 GB. What are your options?'],
  },
  {
    id: 'cloud-spot-checkpoints',
    role: 'cloud',
    kind: 'technical',
    level: 'core',
    topic: 'Spot capacity',
    prompt: 'Your manager wants to cut the training bill by moving a 20-hour job to spot instances. What do you need to get right?',
    answer: `Spot capacity is spare hardware at a large discount that the provider can take back with short notice: two minutes on AWS, about 30 seconds on Google Cloud. The danger is losing work. Without checkpoints a 20-hour job needs 20 uninterrupted hours; at one interruption every ten hours on average, the chance of that is e to the minus 2, about 14%, and the expected wall-clock time is around 65 hours, which can cost more than on-demand.

So the first requirement is checkpoints that contain everything needed to continue exactly: weights, optimizer and scheduler state, the step, and the data loader's position and random state. They must be written atomically, to a temporary file and then renamed, and copied to object storage, because the instance's disk disappears with it.

Then the interval. Young's rule puts the best interval near the square root of two times the save time times the mean time between interruptions: a 3-minute save and 10 hours between interruptions gives about an hour. The total cost is flat near the optimum, so roughly right is fine.

I also handle the warning by saving on SIGTERM, spread requests across instance types and zones so one busy pool does not stall the job, and compare expected spot hours times the spot price with the on-demand cost. On SageMaker, managed spot training does the restart and checkpoint sync for me.`,
    covers: [
      'Interruption notice lengths',
      'Why long jobs without checkpoints rarely finish',
      'Complete, atomic checkpoints in object storage',
      'Young’s rule for the interval',
      'Diversifying instance pools; expected cost versus on-demand',
    ],
    redFlags: ['Saving only the model weights', 'Checkpointing to local disk', 'Assuming spot is always cheaper regardless of interruptions'],
    followUps: ['How would you test that resume really works?', 'When would you keep a job on on-demand anyway?'],
  },
  {
    id: 'cloud-iam-job',
    role: 'cloud',
    kind: 'technical',
    level: 'core',
    topic: 'IAM for ML workloads',
    prompt: 'How should a training job get access to its data in S3, and how would you scope it?',
    answer: `The job should run as an IAM role, never with access keys. On SageMaker that is the execution role; on EC2, an instance profile; on Vertex AI, a service account. The platform hands the job short-lived credentials that rotate automatically, so there is nothing in the image, the repository or a notebook to leak.

For scope I follow least privilege: s3:GetObject on the one dataset prefix it reads, s3:PutObject on its output and checkpoint prefixes, and permission to write logs. Not s3:* on the bucket, and certainly not on every bucket. If the data is encrypted with a customer-managed KMS key, the role also needs decrypt on that key.

I rely on how evaluation works: everything is implicitly denied, an Allow grants, and an explicit Deny anywhere beats every Allow. So for things that must never happen, such as anyone except CI deleting released models, I put an explicit Deny in the bucket policy; it survives someone later attaching a broad policy. Organization guardrails can cap what any role in an account may do, for example blocking the largest GPU types in development accounts.

Two details people miss: whoever submits the job needs iam:PassRole on that role, scoped to the service; and cross-account access needs an Allow on both sides.`,
    covers: [
      'Roles and temporary credentials instead of keys',
      'Least-privilege actions and prefixes',
      'Implicit deny, Allow, explicit Deny precedence',
      'iam:PassRole and cross-account rules',
    ],
    redFlags: ['Access keys in environment variables or images', 'Granting s3:* or FullAccess policies', 'Not knowing an explicit Deny overrides an Allow'],
    followUps: ['How would you find out which permissions a job actually uses?', 'How would a GitHub Actions workflow deploy without stored keys?'],
  },
  {
    id: 'cloud-private-network',
    role: 'cloud',
    kind: 'technical',
    level: 'core',
    topic: 'Networking',
    prompt: 'Design the network for training instances that must not be reachable from the internet but need to read S3 and install packages.',
    answer: `I put the instances in private subnets: their route table has no route to an internet gateway and they have no public IPs, so nothing outside can open a connection to them. Security groups allow no inbound traffic except what the cluster needs between its own nodes.

For S3 I add a gateway VPC endpoint to the private route tables. S3 traffic then stays on the AWS network, and it avoids the NAT gateway, which charges per gigabyte processed; for a team reading terabytes a month that is often thousands of dollars. Hosted services like Bedrock or ECR get interface endpoints, so those calls stay private too.

For package installs I have two options. A NAT gateway in a public subnet lets instances start outbound connections while still being unreachable from outside. Better for repeatability is to bake dependencies into the training image or use a private package mirror, so jobs do not depend on the internet at all.

For people, I avoid opening SSH or Jupyter ports to the world; 0.0.0.0/0 on port 8888 gets scanned within minutes. Access goes through Session Manager, a VPN or the managed notebook service.

I also plan addresses early: CIDR blocks that do not overlap with other VPCs or the office, and subnets big enough for autoscaling, since each instance or pod consumes addresses and AWS reserves five per subnet.`,
    covers: [
      'Private subnets with no public IPs',
      'Gateway endpoint for S3 to avoid NAT charges',
      'NAT or baked images for outbound needs',
      'No ports open to the world; managed access paths',
      'Non-overlapping CIDR planning',
    ],
    redFlags: ['Public subnets with public IPs for convenience', 'Not knowing NAT gateways charge per GB', 'Overlapping address ranges'],
    followUps: ['How do multi-node training clusters change the design?', 'How would you call a hosted model API without crossing the internet?'],
  },
  {
    id: 'cloud-data-loading',
    role: 'cloud',
    kind: 'technical',
    level: 'senior',
    topic: 'Data loading from object storage',
    prompt: 'GPU utilization on a training job reading images from S3 is 30%. How do you diagnose and fix it?',
    answer: `First I confirm the GPU is waiting on data: profile the loop, or replace the data loader with random tensors and see whether throughput jumps. If it does, the input pipeline is the bottleneck.

Then I do the arithmetic. If the GPU consumes 3,000 images a second at 150 KB each, storage must deliver about 450 MB/s. With millions of small objects, each GET pays a time to first byte of tens of milliseconds, so throughput is roughly parallel requests times object size divided by request time. With 16 requests in flight and 30 ms each, that is about 530 requests a second, 80 MB/s, far short. Bandwidth is not the problem; latency per request is.

The fixes, in order: pack samples into large shards of a few hundred megabytes (WebDataset or similar) so latency is paid once per shard; read many shards in parallel with several workers; and shuffle at two levels, shard order plus a buffer. I also check the request rate: S3 supports at least 5,500 GETs a second per prefix, so very high rates need more prefixes or larger objects.

Placement matters too: data in the same region as the GPUs, a shared file system like FSx for Lustre when many nodes read the same data repeatedly, or a local NVMe cache for multi-epoch jobs. On SageMaker, FastFile mode works well with large sequential shards and badly with millions of random small reads.`,
    covers: [
      'Confirm the bottleneck before fixing it',
      'Throughput arithmetic: requests in flight × size ÷ latency',
      'Sharding, parallel reads, two-level shuffling',
      'Per-prefix request limits',
      'Same-region data, shared file systems, local caches',
    ],
    redFlags: ['Buying a bigger network interface first', 'Not quantifying required throughput', 'Ignoring per-request latency'],
    followUps: ['How does this change with eight GPUs per node and four nodes?', 'What do you lose by sharding, and how do you get it back?'],
  },
  {
    id: 'cloud-managed-vs-vm',
    role: 'cloud',
    kind: 'technical',
    level: 'core',
    topic: 'Managed training services',
    prompt: 'When would you use SageMaker training jobs or Vertex AI custom jobs instead of running training on your own VMs?',
    answer: `A managed job turns a machine into a request: I describe the script, the container, the instance type and the data, and the service provisions instances, copies or mounts the data, runs the script, uploads the model and tears everything down. Provisioning is not billed; the download, training and upload are.

The biggest saving is usually not the price per hour, which is often slightly higher for ml instance types, but the idle time that disappears. A VM someone forgets to stop overnight can cost more than the training itself. Managed jobs also give a repeatable environment from pinned images, logs and metrics by default, a record of every job's settings, managed spot training with checkpoint sync, and a role instead of keys.

The cost is the interactive machine. Each job pays a few minutes of start-up, debugging is less direct, and you work within the service's contract: on SageMaker, data under /opt/ml/input/data, the model in /opt/ml/model, checkpoints in /opt/ml/checkpoints; on Vertex AI, /gcs paths and AIP_MODEL_DIR. I write the script against those paths with local defaults, so the same code runs on a laptop.

So I default to managed jobs for anything repeatable, such as fine-tunes, retraining and sweeps, and keep a VM or notebook for exploration, with idle shutdown turned on.`,
    covers: [
      'What the service does and which phases are billed',
      'Idle time as the main saving',
      'The /opt/ml or AIP_MODEL_DIR contract',
      'Trade-offs: start-up time, less interactivity',
    ],
    redFlags: ['Claiming managed is always cheaper per hour', 'Saving the model outside the model directory', 'No view on when a VM is better'],
    followUps: ['File or FastFile input mode: how do you choose?', 'How would you make the same script run locally and in a managed job?'],
  },
  {
    id: 'cloud-api-vs-selfhost',
    role: 'cloud',
    kind: 'technical',
    level: 'senior',
    topic: 'Model APIs versus self-hosting',
    prompt: 'Your product calls a hosted LLM API and the bill is growing. Leadership asks whether to self-host an open-weight model instead. How do you answer?',
    answer: `I compare whole months, because the two options have different cost shapes. The API scales with traffic: requests times input and output tokens times prices, and nothing when idle. Self-hosting has a floor and steps: at least one GPU running all 730 hours of the month, more GPUs as the busiest hour grows, plus the engineering time to run the service, which is fixed and often underestimated.

The fleet has to be sized for the peak, so if the busiest hour is three times the average, the GPUs are busy at most about a third of the time on average. That is why comparing the API price per token with a GPU's price per token at full utilization is misleading.

With illustrative numbers, 10,000 requests a day of 1,000 input and 300 output tokens is under $300 a month on a cheap API, while one GPU plus ten engineer-hours is over $1,700. The break-even here is around 100,000 requests a day, and it quadruples if running the service takes 40 hours a month instead of 10.

Before self-hosting I would try the cheaper levers: prompt caching, shorter outputs, a smaller model, and batch inference for anything that is not interactive, often at about half price. Self-hosting wins clearly at high steady volume, with an expensive model to replace, a fine-tuned model to serve, or strict latency or control needs. I would measure real throughput with a load test before trusting any break-even figure.`,
    covers: [
      'Proportional versus floor-and-step cost shapes',
      'Peak sizing and low average utilization',
      'People cost in the comparison',
      'Cheaper levers first: caching, smaller models, batch',
      'Load-tested throughput before deciding',
    ],
    redFlags: ['Comparing per-token prices at 100% GPU utilization', 'Leaving out engineering time', 'No numbers at all'],
    followUps: ['Compliance says data must stay in the EU. Does that force self-hosting?', 'What would you log from day one to make this decision later?'],
  },
  {
    id: 'cloud-cost-leaks',
    role: 'cloud',
    kind: 'technical',
    level: 'core',
    topic: 'Cost control',
    prompt: 'The ML team’s cloud bill doubled in three months and nobody can say why. What do you do?',
    answer: `First I make the bill readable. I make sure every resource carries tags such as project, team and environment, activate them as cost allocation tags so they appear in Cost Explorer or the billing export, and group costs by them. The size of the untagged row tells me how much work enforcement needs.

Then I read the bill as named lines with formulas, hours times price, and start with the largest. In ML bills the big lines are usually idle time, not training: notebooks running nights and weekends, which is 730 hours paid for about 174 used, endpoints sized for a peak that rarely comes, forgotten instances and volumes, storage that only grows because checkpoints and their old versions are never deleted, and data transfer through NAT gateways or across regions.

The fixes follow from the formulas: idle shutdown for notebooks, autoscaling or serverless for endpoints, lifecycle rules that expire old checkpoints, noncurrent versions and incomplete multipart uploads, and S3 gateway endpoints. Only after that do I lower prices for the usage that remains: spot for resumable training, and commitments only for the steady floor, because a commitment is paid whether or not it is used.

To keep it from recurring, I set budgets with forecast alerts and anomaly detection per team, knowing that budgets notify but do not stop anything, so hard limits come from quotas and guardrails. And I track unit costs, such as cost per training run or per thousand predictions, so growth and leaks can be told apart.`,
    covers: [
      'Tags activated for billing; attribute first',
      'Largest line first; idle time as the usual culprit',
      'Lifecycle rules, autoscaling, idle shutdown, endpoints',
      'Spot and commitments after removing waste',
      'Forecast and anomaly alerts, quotas, unit costs',
    ],
    redFlags: ['Jumping straight to buying commitments', 'Believing a budget caps spending', 'Only looking at GPU training costs'],
    followUps: ['How would you stop a runaway job over a weekend?', 'Why can a bucket bill more than its listed objects add up to?'],
  },
  {
    id: 'cloud-terraform-plan',
    role: 'cloud',
    kind: 'technical',
    level: 'senior',
    topic: 'Infrastructure as code',
    prompt: 'A pull request changes one line of Terraform and the plan says “1 to add, 0 to change, 1 to destroy”. Walk me through what is happening and how you review it.',
    answer: `Terraform compares three things: the configuration, the state file that maps each address to a real resource, and the real resources, which it refreshes from the cloud API. The plan is the difference. One add and one destroy for a single edited resource means a replacement: the changed argument cannot be updated in place, so Terraform will destroy the resource and create a new one. Changing an instance's AMI does that; changing its instance type does not.

In review I find the argument marked "forces replacement" and ask what lives on that resource. For an instance with nothing on local disk it may be fine. For a bucket, a rename means deleting the bucket and its data. I also look for chains: resources that reference a replaced one can be replaced too, so one change can pull several resources with it.

Safeguards I expect: prevent_destroy on data and state buckets, so such a plan fails; moved blocks when someone only renames a block's label; removed blocks instead of deleting code when we want to stop managing something. State in a shared, locked backend so two people never apply against different records. And CI that runs plan on the pull request, posts it, and after approval applies exactly that saved plan file.

Finally I check whether the plan contains drift, changes someone made in the console. Applying will revert them, so they need to be copied into code first.`,
    covers: [
      'Configuration, state and refreshed reality',
      'Update in place versus forced replacement',
      'Replacement chains through references',
      'prevent_destroy, moved and removed blocks',
      'Locked remote state; apply the reviewed plan file; drift',
    ],
    redFlags: ['Approving without reading destroy lines', 'Deleting a block to stop managing a resource', 'Local state files on laptops'],
    followUps: ['How would you detect drift before someone’s apply reverts it?', 'What should never be stored in Terraform state, and how do you protect it?'],
  },
  {
    id: 'cloud-design-finetune-platform',
    role: 'cloud',
    kind: 'system-design',
    level: 'senior',
    topic: 'Cloud architecture for fine-tuning and serving',
    prompt: 'Design the cloud setup for a team that fine-tunes an 8B model four times a month, within 30 hours per run, serves it to an internal app, and has a $2,500 monthly budget.',
    answer: `I would turn each requirement into a check with a number. Memory: LoRA on 16-bit weights needs about 19 GB with headroom, so a 24 GB GPU such as an L4. Deadline: a 30-minute benchmark gives, say, 20 hours on that instance; on spot with hourly checkpoints, the expected time with interruptions is around 22 hours, inside the limit, while without checkpoints it would blow past it. Budget: four runs on spot cost tens of dollars; the serving endpoint is the real bill, about $1,170 a month for two always-on instances at $0.80 an hour, or about $820 if it autoscales between one and three.

The architecture: a VPC with private subnets, an S3 gateway endpoint and no inbound access from the internet. Data as large shards in a bucket in the same region as the GPUs. Training as a managed spot job running as a least-privilege role, writing checkpoints to /opt/ml/checkpoints and the model to /opt/ml/model, with max_run and max_wait set. Serving on an autoscaling endpoint reachable only inside the VPC, with latency and error alarms.

Operations: everything in Terraform with locked remote state, default tags and prevent_destroy on data buckets; plans reviewed in pull requests and applied from CI. A budget with forecast and anomaly alerts. Lifecycle rules to expire old checkpoints.

I would also ask the obvious question: at the expected traffic, would a hosted model API cost less than the endpoint? If traffic is low, it may, provided a provider can host the fine-tuned adapter. And I would prove the design with a deliberate interruption, a smoke test and a comparison of the first real bill with the estimate.`,
    covers: [
      'Requirements turned into numeric checks',
      'Memory, benchmarked hours, spot deadline maths',
      'Serving as the dominant cost; autoscaling',
      'Private network, roles, same-region data',
      'IaC, budgets, lifecycle rules; API alternative',
    ],
    redFlags: ['No numbers behind instance or budget choices', 'Public endpoints or access keys', 'Optimising training while ignoring serving cost'],
    followUps: ['Traffic grows tenfold. What changes first?', 'How would you run this across AWS and Google Cloud, and would you?'],
  },
];
