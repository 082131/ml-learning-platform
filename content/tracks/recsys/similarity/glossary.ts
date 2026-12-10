import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the recsys/similarity chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'content-based-filtering',
    term: 'Content-based filtering',
    short: 'Recommending items whose features (genre, tags, text, price) resemble the features of items the person liked. Uses only that person’s history plus item descriptions.',
    introducedIn: 'recsys/similarity/content-based',
  },
  {
    id: 'item-features',
    term: 'Item features',
    short: 'Descriptions of an item that exist before anyone interacts with it: genres, tags, words in its description, brand, price. Turned into a vector so items can be compared.',
    introducedIn: 'recsys/similarity/content-based',
  },
  {
    id: 'user-profile',
    term: 'User profile (content-based)',
    short: 'A vector in the same feature space as the items, built by averaging the feature vectors of items the user liked (and subtracting disliked ones). Items close to it are recommended.',
    introducedIn: 'recsys/similarity/content-based',
  },
  {
    id: 'overspecialization',
    term: 'Overspecialization',
    short: 'A content-based recommender’s tendency to suggest only more of the same: it can never recommend a kind of item the person has not already shown interest in. Sometimes called a filter bubble.',
    introducedIn: 'recsys/similarity/content-based',
    aliases: ['filter bubble'],
  },
  {
    id: 'collaborative-filtering',
    term: 'Collaborative filtering',
    short: 'Recommending from the behaviour of many people: if people who agreed with you in the past liked an item, you probably will too. Needs no item features at all.',
    introducedIn: 'recsys/similarity/collaborative-filtering',
    aliases: ['CF'],
  },
  {
    id: 'user-based-cf',
    term: 'User-based collaborative filtering',
    short: 'Predict a person’s rating of an item from the ratings that the most similar people (neighbours) gave that item, weighted by similarity.',
    introducedIn: 'recsys/similarity/collaborative-filtering',
  },
  {
    id: 'item-based-cf',
    term: 'Item-based collaborative filtering',
    short: 'Predict a person’s rating of an item from their own ratings of the most similar items, where items are similar if the same people rate them alike. Behind “customers who bought this also bought”.',
    introducedIn: 'recsys/similarity/collaborative-filtering',
    aliases: ['item-to-item collaborative filtering'],
  },
  {
    id: 'mean-centering',
    term: 'Mean-centering',
    short: 'Subtracting each person’s (or item’s) own average rating before comparing. Turns “4 stars” into “above or below what this person usually gives”, so a generous and a strict rater can agree.',
    introducedIn: 'recsys/similarity/collaborative-filtering',
  },
  {
    id: 'pearson-correlation',
    term: 'Pearson correlation',
    short: 'Cosine similarity of two mean-centered vectors. +1 means the two always move together, −1 opposite, 0 no linear relation. In collaborative filtering it is computed over the co-rated items.',
    introducedIn: 'recsys/similarity/collaborative-filtering',
  },
  {
    id: 'co-rated-items',
    term: 'Co-rated items',
    short: 'The items that both of two people rated (or, for items, the people who rated both). Similarity can only be measured on this overlap, which is often tiny.',
    introducedIn: 'recsys/similarity/collaborative-filtering',
  },
] satisfies GlossaryTerm[];
