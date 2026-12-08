// Quick polls for a trip or gathering: 2 to 6 options, one vote each,
// live results with faces. Whoever asked can close or remove it.

import { useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';

import { BarChart3, Plus } from 'lucide-react-native';

import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { IdeaFaces } from '@/components/trips/IdeaBits';
import { Sheet } from '@/components/trips/TripAddSheets';
import {
  useClosePoll,
  useCreatePoll,
  useDeletePoll,
  usePolls,
  useVotePoll,
} from '@/hooks/trips/useGathering';
import { colors } from '@/theme/colors';
import { gatheringStyles as styles } from '@/styles/trips/gatheringStyles';
import { tripPageStyles } from '@/styles/trips/tripPageStyles';

import type { TripPoll } from '@/types/trip';

function PollCard({ poll, tripId }: { poll: TripPoll; tripId: number }) {
  const vote = useVotePoll(tripId);
  const close = useClosePoll(tripId);
  const remove = useDeletePoll(tripId);
  const closed = !!poll.closed_at;
  const leader = Math.max(...poll.options.map((option) => option.votes));

  function options() {
    if (!poll.can_close) return;
    Alert.alert(poll.question, undefined, [
      { text: closed ? 'Reopen poll' : 'Close poll', onPress: () => close.mutate(poll.id) },
      { text: 'Remove poll', style: 'destructive', onPress: () => remove.mutate(poll.id) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  return (
    <Pressable style={styles.card} onLongPress={options}>
      <View style={styles.pollTop}>
        <AppText style={[styles.text, { fontWeight: '700', flex: 1 }]}>{poll.question}</AppText>
        <AppText style={styles.subtle}>
          {closed ? 'Closed' : `${poll.total_votes} vote${poll.total_votes === 1 ? '' : 's'}`}
        </AppText>
      </View>

      {poll.options.map((option) => {
        const mine = poll.my_vote === option.id;
        const share = poll.total_votes ? option.votes / poll.total_votes : 0;
        const winning = closed && option.votes === leader && leader > 0;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="button"
            accessibilityState={{ selected: mine, disabled: closed }}
            disabled={closed}
            style={styles.pollOption}
            onPress={() => vote.mutate({ pollId: poll.id, option: option.id })}
          >
            <View style={styles.pollTop}>
              <AppText style={[styles.text, (mine || winning) && styles.pollMine]}>
                {option.text}
                {mine ? '  ✓' : ''}
              </AppText>
              <IdeaFaces people={option.voters} size={20} />
            </View>
            <View style={styles.pollBar}>
              <View style={[styles.pollFill, { width: `${Math.round(share * 100)}%` }]} />
            </View>
          </Pressable>
        );
      })}

      <AppText style={styles.subtle}>
        Asked by {poll.created_by_username}
        {closed ? '' : ' · tap an option to vote'}
      </AppText>
    </Pressable>
  );
}

export function PollsSection({ tripId, readOnly }: { tripId: number; readOnly?: boolean }) {
  const { data: polls = [] } = usePolls(tripId);
  const create = useCreatePoll(tripId);
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [answers, setAnswers] = useState(['', '']);

  function save() {
    const option_texts = answers.map((text) => text.trim()).filter(Boolean);
    if (!question.trim() || option_texts.length < 2) return;
    create.mutate(
      { trip: tripId, question: question.trim(), option_texts },
      {
        onSuccess: () => {
          setOpen(false);
          setQuestion('');
          setAnswers(['', '']);
        },
        onError: () => Alert.alert('Error', 'Could not create the poll.'),
      }
    );
  }

  return (
    <View>
      {polls.map((poll) => (
        <PollCard key={poll.id} poll={poll} tripId={tripId} />
      ))}

      {!readOnly && (
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginBottom: 12 }}
          onPress={() => setOpen(true)}
        >
          <BarChart3 size={14} color={colors.primary} />
          <AppText style={{ fontSize: 14, color: colors.primary, fontWeight: '600' }}>
            New poll
          </AppText>
        </Pressable>
      )}

      <Sheet visible={open} title="New poll" onClose={() => setOpen(false)}>
        <TextInput
          style={tripPageStyles.input}
          placeholder="Ask something, e.g. Turkey or ham?"
          placeholderTextColor={colors.textSubtle}
          value={question}
          onChangeText={setQuestion}
          autoFocus
        />
        {answers.map((answer, index) => (
          <TextInput
            key={index}
            style={tripPageStyles.input}
            placeholder={`Option ${index + 1}`}
            placeholderTextColor={colors.textSubtle}
            value={answer}
            onChangeText={(text) =>
              setAnswers((current) => current.map((item, i) => (i === index ? text : item)))
            }
          />
        ))}
        {answers.length < 6 && (
          <Pressable
            accessibilityRole="button"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 }}
            onPress={() => setAnswers((current) => [...current, ''])}
          >
            <Plus size={16} color={colors.primary} />
            <AppText style={styles.link}>Add an option</AppText>
          </Pressable>
        )}
        <AppButton
          title={create.isPending ? 'Saving…' : 'Ask'}
          disabled={create.isPending || !question.trim() || answers.filter((a) => a.trim()).length < 2}
          onPress={save}
        />
      </Sheet>
    </View>
  );
}
