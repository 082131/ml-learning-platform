// Small, readable datasets shared by the NLP lessons, their tests and the Python fixtures. Written for these lessons.

/** Six help-desk messages: the corpus of the bag-of-words and TF-IDF lesson. */
export const HELP_DOCS = [
  'refund for a broken blender',
  'the blender arrived late',
  'how do I reset my password',
  'password reset email never arrived',
  'late delivery and no refund',
  'the app crashes when I reset settings',
];

export interface Ticket {
  text: string;
  label: 'billing' | 'delivery' | 'account';
}

/** Training tickets for the Naive Bayes lesson and the capstone. */
export const TRAIN_TICKETS: Ticket[] = [
  { text: 'charged twice for my order please refund', label: 'billing' },
  { text: 'refund has not arrived on my card', label: 'billing' },
  { text: 'invoice shows the wrong price', label: 'billing' },
  { text: 'cancel my subscription and refund the charge', label: 'billing' },
  { text: 'card payment failed but money was taken', label: 'billing' },
  { text: 'parcel arrived late and damaged', label: 'delivery' },
  { text: 'tracking says delivered but no parcel', label: 'delivery' },
  { text: 'courier left my order at the wrong address', label: 'delivery' },
  { text: 'delivery is late again', label: 'delivery' },
  { text: 'cannot log in after password reset', label: 'account' },
  { text: 'reset password email never arrived', label: 'account' },
  { text: 'change the email on my account', label: 'account' },
];

/** Held-out tickets: the model never sees them during training. */
export const TEST_TICKETS: Ticket[] = [
  { text: 'refund for the late parcel', label: 'billing' },
  { text: 'my parcel never arrived', label: 'delivery' },
  { text: 'payment taken twice', label: 'billing' },
  { text: 'locked out of my account', label: 'account' },
  { text: 'courier lost my order', label: 'delivery' },
  { text: 'password reset link expired', label: 'account' },
];

/** Tiny corpus for the bigram language model lesson. */
export const LM_SENTENCES = [
  'the cat sat on the mat',
  'the dog sat on the rug',
  'the cat saw the dog',
  'a dog sat on a mat',
];

/** Tiny corpus for word2vec: animals and food words used in the same kinds of contexts. */
export const W2V_SENTENCES = [
  'the cat drinks milk',
  'the dog drinks water',
  'the cat chases the mouse',
  'the dog chases the cat',
  'i eat bread and cheese',
  'i eat cheese and bread',
  'the mouse eats cheese',
  'i drink milk and water',
  'the dog eats bread',
  'the cat eats cheese',
].map((s) => s.split(' '));
