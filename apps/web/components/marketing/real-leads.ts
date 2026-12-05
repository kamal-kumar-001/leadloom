/**
 * Real public posts from a read-only collection run (Dec 4, 2026) for one
 * product, a comment-to-DM tool for Instagram. Titles and dates are copied
 * from the public threads; the fit line is why a person reviewing the run
 * judged it relevant. Nothing was posted or sent in response to any of them.
 */
export type RealLead = {
  community: string;
  title: string;
  posted: string;
  fit: string;
  url: string;
};

export const REAL_LEADS: RealLead[] = [
  {
    community: 'r/InstagramMarketing',
    title: 'Best free auto-DM-tool?',
    posted: 'Nov 9, 2026',
    fit: 'Looking for a free comment-to-DM tool for about 400 DMs a month.',
    url: 'https://www.reddit.com/r/InstagramMarketing/comments/1xrmdor/best_free_autodmtool/',
  },
  {
    community: 'r/InstagramMarketing',
    title: 'Anyone having issues with MANYCHAT?',
    posted: 'Oct 31, 2026',
    fit: 'Their comment-to-DM automation worked for months, then stopped sending replies and DMs.',
    url: 'https://www.reddit.com/r/InstagramMarketing/comments/1xkga0w/anyone_having_issues_with_manychat/',
  },
  {
    community: 'r/socialmedia',
    title: 'Affordable alternatives to ManyChat for Comment-to-DM?',
    posted: 'Aug 26, 2026',
    fit: 'Finds the current tool too expensive as the audience grows and wants a cheaper comment-to-DM option.',
    url: 'https://www.reddit.com/r/socialmedia/comments/1vypfau/affordable_alternatives_to_manychat_for/',
  },
];
