import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'ft-l7-which-ckpt',
    type: 'choice',
    prompt: 'Over 5 epochs, training loss falls steadily from 2.0 to 1.0. Validation loss falls to 1.26 at epoch 2, then climbs to 1.36 by epoch 5. Which checkpoint should you ship?',
    options: [
      { text: 'Epoch 5, because its training loss is lowest', correct: false, explain: 'Training loss measures how well the model fits examples it has already seen. After epoch 2 that improvement is memorization, which the rising validation loss exposes.' },
      { text: 'Epoch 2, the lowest validation loss', correct: true, explain: 'Validation loss is the estimate of performance on new inputs. The point where it bottoms out is where learning the task stops and memorizing the examples starts.' },
      { text: 'An average of the epoch 2 and epoch 5 weights', correct: false, explain: 'Weight averaging is a real technique, but averaging with an over-fitted checkpoint pulls the model toward memorization; it does not beat simply keeping the best one.' },
      { text: 'Epoch 3, a compromise between the two losses', correct: false, explain: 'There is nothing to balance: training loss is not a goal in itself. Only the held-out loss (and your task evaluation) decides.' },
    ],
  },
  {
    id: 'ft-l7-steps',
    type: 'numeric',
    prompt: '6,000 training examples, effective batch size 32, 3 epochs. How many optimizer steps does the run take? (Round each epoch up to whole steps.)',
    answer: 564,
    tolerance: 0,
    hint: 'Steps per epoch = examples ÷ batch, rounded up; then multiply by the epochs.',
    explain: '6,000 / 32 = 187.5, so 188 steps per epoch; 188 × 3 = 564 steps. With eval_steps=47 you would evaluate four times per epoch.',
  },
  {
    id: 'ft-l7-small-data',
    type: 'choice',
    prompt: 'The same model and learning rate are fine-tuned on 500 examples and on 20,000 examples. Why does the 500-example run start overfitting much earlier?',
    options: [
      { text: 'Smaller datasets use a smaller effective learning rate', correct: false, explain: 'The learning rate is the same; what differs is how many distinct examples share it.' },
      { text: 'Each epoch is shorter, so warmup takes up more of it', correct: false, explain: 'Warmup is a small fraction of steps in both runs and only affects the first moments of training.' },
      { text: 'Fewer distinct examples are faster to memorize', correct: true, explain: 'Each epoch repeats the same 500 examples, so after a couple of passes the cheapest way to lower the loss is to remember them. With 20,000 the model sees each example less often relative to how much there is to learn.' },
      { text: 'The validation set becomes too small to measure loss', correct: false, explain: 'The validation set is separate and can be the same size in both runs.' },
    ],
  },
  {
    id: 'ft-l7-underfit',
    type: 'choice',
    prompt: 'After 3 epochs at ¼ of the usual learning rate, validation loss is still falling at the final evaluation and the general-skills score has barely moved. What is the most reasonable next step?',
    options: [
      { text: 'Train longer or raise the learning rate toward the usual value', correct: true, explain: 'The run has not reached its best point yet: it is under-fitted. Small steps forget little but also learn slowly.' },
      { text: 'Stop: a falling validation loss means the model is overfitting', correct: false, explain: 'Overfitting shows as validation loss rising while training loss keeps falling. A still-falling validation loss means there is more to learn.' },
      { text: 'Add more general data, since forgetting is the main risk', correct: false, explain: 'The general score barely moved, so forgetting is not the problem here; learning the task is.' },
      { text: 'Lower the learning rate further to be safe', correct: false, explain: 'That would learn even more slowly; nothing in these curves suggests instability.' },
    ],
  },
  {
    id: 'ft-l7-forgetting',
    type: 'choice',
    prompt: 'A full fine-tune lifts your support-task score from 71% to 85%, but the model’s maths benchmark drops from 74% to 63%. Which change is most likely to keep the gain and reduce the drop?',
    options: [
      { text: 'Train for more epochs so the model has time to recover its maths', correct: false, explain: 'More epochs on support data push the weights further toward the task, which usually increases forgetting.' },
      { text: 'Mix some general instruction data into the training set', correct: true, explain: 'Replaying general data keeps those skills in the loss, so the weights cannot drift freely away from them. Lower learning rates and LoRA also help.' },
      { text: 'Raise the learning rate so training finishes sooner', correct: false, explain: 'Larger steps change the weights more, which tends to make forgetting worse, not better.' },
      { text: 'Evaluate on the support set only, since maths is not the job', correct: false, explain: 'That hides the problem rather than solving it; users of an assistant still ask questions outside the narrow task.' },
    ],
  },
  {
    id: 'ft-l7-lr-size',
    type: 'choice',
    prompt: 'Pretraining used a peak learning rate around 3e-4, yet full fine-tuning of the same model usually starts near 2e-5. What is the reason for the smaller rate?',
    options: [
      { text: 'Fine-tuning datasets have longer sequences', correct: false, explain: 'Sequence length does not set the learning rate; and chat examples are often shorter than pretraining documents.' },
      { text: 'The model already works; big steps overwrite it', correct: true, explain: 'Pretraining builds knowledge from random weights. Fine-tuning starts from a good point and only needs small adjustments; large steps destroy useful features (forgetting) and can destabilise training.' },
      { text: 'AdamW is not used for fine-tuning', correct: false, explain: 'AdamW is the standard optimizer for both.' },
      { text: 'A smaller rate is needed for bf16 precision to work', correct: false, explain: 'bf16 training is used at both stages with these rates; precision does not dictate the ten-fold difference.' },
    ],
  },
  {
    id: 'ft-l7-lora-forget',
    type: 'choice',
    prompt: 'Biderman et al. (2024) compared LoRA with full fine-tuning on the same data. Which pair of findings matches their title?',
    options: [
      { text: 'LoRA learns the target task less and keeps more general skills', correct: true, explain: '"LoRA Learns Less and Forgets Less": fewer trainable directions limit both how far the model moves toward the new task and how much of the old behaviour is lost.' },
      { text: 'LoRA learns more and forgets more, because its rate is higher', correct: false, explain: 'LoRA does use a higher learning rate, but on far fewer parameters; the net effect they measured was smaller change in both directions.' },
      { text: 'Both methods learn and forget the same amount; LoRA is just cheaper', correct: false, explain: 'They found a real gap on hard domains such as code and maths, in both learning and forgetting.' },
      { text: 'LoRA forgets nothing because the original weights are frozen', correct: false, explain: 'The base weights are frozen, but the adapter changes the model’s outputs; forgetting is smaller, not zero.' },
    ],
  },
];

export const checkpointExercise: Exercise = {
  id: 'ft-pick-checkpoint',
  prompt:
    'Write `pick_checkpoint(val_losses, patience)`. `val_losses` holds the validation loss at each evaluation, in order. Walk through them: a loss strictly lower than the best so far becomes the new best and resets a counter to 0; any other loss (after the first) adds 1 to the counter. Stop at the evaluation where the counter reaches `patience`. Return `(best_index, stop_index)`; if the counter never reaches `patience`, `stop_index` is the last index.',
  starter: `def pick_checkpoint(val_losses, patience):
    return len(val_losses) - 1, len(val_losses) - 1`,
  hints: [
    'Keep best (an index) and waited (a counter); loop with enumerate.',
    'Compare with val_losses[best], and return as soon as waited == patience.',
  ],
  solution: `def pick_checkpoint(val_losses, patience):
    best, waited = 0, 0
    for k, loss in enumerate(val_losses):
        if k == 0:
            continue
        if loss < val_losses[best]:
            best, waited = k, 0
        else:
            waited += 1
            if waited == patience:
                return best, k
    return best, len(val_losses) - 1`,
  explanation:
    'The checkpoint you keep is the best one, which is usually not the one where training stopped: early stopping needs a few evaluations past the minimum to be sure the loss is really rising rather than just noisy.',
  tests: `assert pick_checkpoint([2.0, 1.6, 1.4, 1.3, 1.27, 1.26, 1.27, 1.30, 1.34], 2) == (5, 7)
assert pick_checkpoint([2.0, 1.5, 1.2, 1.0], 2) == (3, 3)
assert pick_checkpoint([1.0, 1.1, 1.2, 0.9], 3) == (3, 3)
assert pick_checkpoint([1.0, 1.1, 1.2, 0.9], 2) == (0, 2)
assert pick_checkpoint([1.5, 1.5, 1.5], 1) == (0, 1)
assert pick_checkpoint([3.0], 2) == (0, 0)`,
};
