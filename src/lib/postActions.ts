
import { ask } from './dialog';
import { blockUser, deletePost, reportPost } from './cloud';
import type { Post } from './cloud';
import { fmt, line, lines, T } from './i18n';
import type { Pair } from './i18n';
import { REPORT_REASONS } from './moderation';

/** The "⋯" menu on a post: report or block for others' posts, delete for your own.
 *  onRemoved('post') hides this one post; onRemoved('user') hides everything from its author. */
export function openPostMenu(post: Post, me: string, onRemoved: (what: 'post' | 'user') => void) {
  if (post.user_id === me) {
    ask(line(T.yourPost), undefined, [
      { text: line(T.deleteFromCommunity), style: 'destructive', onPress: async () => {
        try { await deletePost(post.id, post.photo_path); onRemoved('post'); } catch { ask(line(T.deleteFail), lines(T.checkInternet)); }
      } },
      { text: line(T.cancel), style: 'cancel' },
    ]);
    return;
  }
  const who = post.profiles?.username ? `@${post.profiles.username}` : null;
  const blockQ: Pair = [fmt(T.blockQ, { u: who ?? T.thisUser[0] })[0], fmt(T.blockQ, { u: who ?? T.thisUser[1] })[1]]; // each language with its own word for 'this user'
  ask(line(T.thisPost), undefined, [
    { text: line(T.reportPost), onPress: () => askReason(post, onRemoved) },
    {
      text: who ? line(fmt(T.blockWho, { u: who })) : line(T.block),
      style: 'destructive',
      onPress: () =>
        ask(line(blockQ), lines(T.blockMsg), [
          { text: line(T.cancel), style: 'cancel' },
          { text: line(T.block), style: 'destructive', onPress: async () => {
            try { await blockUser(me, post.user_id); onRemoved('user'); } catch { ask(line(T.blockFail), lines(T.checkInternet)); }
          } },
        ]),
    },
    { text: line(T.cancel), style: 'cancel' },
  ]);
}

function askReason(post: Post, onRemoved: (what: 'post' | 'user') => void) {
  ask(line(T.whyReport), undefined, [
    ...REPORT_REASONS.map((reason) => ({
      text: line(reason),
      onPress: async () => {
        try {
          await reportPost(post.id, reason[0]); // stored in English for moderation
          onRemoved('post'); // hide it for the reporter straight away
          ask(line(T.thanks), lines(T.thanksMsg));
        } catch {
          ask(line(T.reportFail), lines(T.checkInternet));
        }
      },
    })),
    { text: line(T.cancel), style: 'cancel' as const },
  ]);
}
