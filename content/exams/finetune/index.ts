import type { ExamDef } from '@/lib/exam/types';
import { tasks } from './handson';
import { questions } from './questions';

export const finetuneExam: ExamDef = {
  track: 'finetune',
  title: 'LLM Fine-tuning and Training certification exam',
  summary:
    'Scenario and calculation questions at the level of the data preparation, fine-tuning and evaluation domains of NVIDIA NCP-GENL and the model customization topics of AWS AIP-C01, extended with this track’s training practice: loss and compute, chat templates and masking, dataset quality, SFT, LoRA and QLoRA memory, RLHF and DPO, and honest evaluation.',
  certifications: [
    {
      name: 'NVIDIA-Certified Professional: Generative AI LLMs (NCP-GENL)',
      vendor: 'NVIDIA',
      url: 'https://www.nvidia.com/en-us/learn/certification/generative-ai-llm-professional/',
      format:
        '60–70 questions in 120 minutes. Its data preparation, fine-tuning (including parameter-efficient methods) and evaluation domains are the core of this exam; the Inference exam covers its optimization and GPU parts.',
    },
    {
      name: 'AWS Certified Generative AI Developer – Professional (AIP-C01)',
      vendor: 'AWS',
      url: 'https://aws.amazon.com/certification/certified-generative-ai-developer-professional/',
      format:
        'Choosing between prompting, retrieval and model customization, preparing data for fine-tuning, and testing and evaluating foundation-model applications. 65 scored questions, pass at 750/1000.',
    },
  ],
  domains: [
    {
      id: 'foundations',
      title: 'How LLMs learn and when to fine-tune',
      count: 12,
      maps: 'NCP-GENL: LLM fundamentals · AIP-C01: choosing a customization approach',
    },
    {
      id: 'pretraining',
      title: 'Pretraining, compute and training runs',
      count: 12,
      maps: 'NCP-GENL: model training and scaling',
    },
    {
      id: 'data',
      title: 'Instruction data and dataset quality',
      count: 16,
      maps: 'NCP-GENL: data preparation · AIP-C01: data for customization',
    },
    { id: 'sft', title: 'Supervised fine-tuning', count: 12, maps: 'NCP-GENL: fine-tuning' },
    {
      id: 'peft',
      title: 'LoRA, QLoRA and GPU memory',
      count: 16,
      maps: 'NCP-GENL: parameter-efficient fine-tuning and GPU memory',
    },
    {
      id: 'alignment',
      title: 'Preference tuning: RLHF and DPO',
      count: 16,
      maps: 'NCP-GENL: alignment and safety',
    },
    {
      id: 'evaluation',
      title: 'Evaluating fine-tunes',
      count: 16,
      maps: 'NCP-GENL: evaluation · AIP-C01: testing and evaluation',
    },
  ],
  minutes: 150,
  passPercent: 75,
  questions,
  handsOn: { minutes: 120, passPercent: 70, tasks },
};
