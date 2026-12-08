import { useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';

import { router, useLocalSearchParams } from 'expo-router';

import { AppScreen } from '@/components/ui/layout/AppScreen';
import { BackButton } from '@/components/ui/BackButton';

import { CreationFooter } from '@/components/creation/CreationFooter';
import { CreationHeader } from '@/components/creation/CreationHeader';
import { CreationProgress } from '@/components/creation/CreationProgress';
import { CreationSuccess } from '@/components/creation/CreationSuccess';

import { CreateTripDestinationStep } from '@/components/trips/create/CreateTripDestinationStep';
import { CreateTripDatesStep } from '@/components/trips/create/CreateTripDatesStep';
import { format } from 'date-fns';
import { TripVisaCard } from '@/components/travel/TripVisaCard';
import { CreateTripReviewStep } from '@/components/trips/create/CreateTripReviewStep';
import { CreateTripSuccessStep } from '@/components/trips/create/CreateTripSuccessStep';

import { useCreateTrip } from '@/hooks/trips/useCreateTrip';
import { useCircles } from '@/hooks/circles/useCircles';
import { getJustMeCircle } from '@/services/circles';
import { JUST_ME, WhosGoingStep } from '@/components/trips/create/WhosGoingStep';
import { useQueryClient } from '@tanstack/react-query';

import { creationFlowStyles as styles } from '@/styles/creation/creationFlowStyles';
import { askForPushOnce } from '@/utils/push/push';

// Started from a circle: where, when, review. Started from + (no circle):
// where, when, then who's going (Just me picked), then review.
const circleSteps = [
  { label: 'Destination' },
  { label: 'Dates' },
  { label: 'Review' },
  { label: 'Created' },
];
const openSteps = [
  { label: 'Where' },
  { label: 'When' },
  { label: 'Who' },
  { label: 'Review' },
];

type WizardStep = 1 | 2 | 3 | 4 | 5;

export default function AddTripScreen() {
  // "Plan a trip" from a Someday item opens this with the place filled in.
  const prefill = useLocalSearchParams<{
    id: string;
    title?: string;
    destination?: string;
    latitude?: string;
    longitude?: string;
  }>();
  const { id } = prefill;
  // No circle yet (opened from + on any tab): ask who's going.
  const pickWho = !id || id === 'new';
  const [who, setWho] = useState<number>(JUST_ME);
  const circleId = pickWho ? who : Number(id);
  const { data: circles = [] } = useCircles();
  const queryClient = useQueryClient();
  const steps = pickWho ? openSteps : circleSteps;
  // Step numbers: 1 where, 2 when, 3 who (open only), REVIEW, DONE.
  const REVIEW = (pickWho ? 4 : 3) as WizardStep;
  const DONE = (pickWho ? 5 : 4) as WizardStep;
  const [finalCircle, setFinalCircle] = useState<number | null>(null);

  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [createdTripId, setCreatedTripId] = useState<number | null>(
    null
  );

  const [title, setTitle] = useState(prefill.title ?? '');
  const [description, setDescription] = useState('');

  const [destinationName, setDestinationName] = useState(prefill.destination ?? '');
  const [latitude, setLatitude] = useState(prefill.latitude ?? '');
  const [longitude, setLongitude] = useState(prefill.longitude ?? '');

  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState<Date | null>(null);

  const [showStartDatePicker, setShowStartDatePicker] =
    useState(false);
  const [showEndDatePicker, setShowEndDatePicker] =
    useState(false);

  const createTripMutation = useCreateTrip(circleId);

  function goBackStep() {
    if (currentStep === 1) {
      router.back();
      return;
    }

    setCurrentStep((step) => (step - 1) as WizardStep);
  }

  function validateDestinationStep() {
    if (!title.trim()) {
      Alert.alert('Missing trip name', 'Please add a trip name.');
      return false;
    }

    return true;
  }

  function validateDatesStep() {
    if (endDate && endDate < startDate) {
      Alert.alert(
        'Invalid dates',
        'End date cannot be before start date.'
      );
      return false;
    }

    return true;
  }

  function handleNext() {
    if (currentStep === 1 && !validateDestinationStep()) {
      return;
    }

    if (currentStep === 2 && !validateDatesStep()) {
      return;
    }

    if (currentStep < REVIEW) {
      setCurrentStep((step) => (step + 1) as WizardStep);
    }
  }

  async function handleCreateTrip() {
    if (!validateDestinationStep() || !validateDatesStep()) {
      return;
    }

    try {
      let circle = circleId;
      if (pickWho && who === JUST_ME) {
        circle = (await getJustMeCircle()).id;
        queryClient.invalidateQueries({ queryKey: ['circles'] });
      }
      setFinalCircle(circle);
      const createdTrip = await createTripMutation.mutateAsync({
        circle,
        title: title.trim(),
        description,
        start_date: startDate.toISOString().split('T')[0],
        end_date: endDate
          ? endDate.toISOString().split('T')[0]
          : undefined,
        destination_name: destinationName,
        latitude: latitude || undefined,
        longitude: longitude || undefined,
      });

      setCreatedTripId(createdTrip.id);
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      setCurrentStep(DONE);
      // A good moment to ask about push: countdowns for this trip.
      setTimeout(() => askForPushOnce().catch(() => {}), 800);
    } catch (error: any) {
      console.error(
        'Create trip error:',
        error.response?.data || error
      );

      Alert.alert('Error', 'Could not create trip.');
    }
  }

  const resultCircle = String(finalCircle ?? id);

  function goToTrips() {
    router.replace({
      pathname: '/circles/[id]/trips',
      params: { id: resultCircle },
    });
  }

  function goToTripDetail() {
    if (!createdTripId) {
      goToTrips();
      return;
    }

    router.replace({
      pathname: '/circles/[id]/trips/[tripId]',
      params: {
        id: resultCircle,
        tripId: String(createdTripId),
      },
    });
  }

  return (
    <AppScreen padded={false}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {currentStep !== DONE && <BackButton onPress={goBackStep} />}

          {currentStep !== DONE && <CreationHeader title="Plan a trip" />}
                    
          {currentStep !== DONE && (
            <CreationProgress
              steps={steps}
              currentStep={currentStep}
            />
          )}

          {currentStep === 1 && (
            <>
              <CreationHeader
                title="Where are you going?"
                subtitle="Destination"
              />

              <CreateTripDestinationStep
                title={title}
                description={description}
                destinationName={destinationName}
                latitude={latitude}
                longitude={longitude}
                onTitleChange={setTitle}
                onDescriptionChange={setDescription}
                onDestinationNameChange={setDestinationName}
                onLatitudeChange={setLatitude}
                onLongitudeChange={setLongitude}
              />

              <CreationFooter
                primaryLabel="Continue"
                onPrimaryPress={handleNext}
              />
            </>
          )}

          {currentStep === 2 && (
            <>
              <CreationHeader
                title="When are you traveling?"
                subtitle="Choose your trip dates."
              />

              <CreateTripDatesStep
                startDate={startDate}
                endDate={endDate}
                showStartDatePicker={showStartDatePicker}
                showEndDatePicker={showEndDatePicker}
                setShowStartDatePicker={setShowStartDatePicker}
                setShowEndDatePicker={setShowEndDatePicker}
                setStartDate={setStartDate}
                setEndDate={setEndDate}
              />

              <CreationFooter
                secondaryLabel="Back"
                onSecondaryPress={goBackStep}
                primaryLabel={pickWho ? 'Continue' : 'Review'}
                onPrimaryPress={handleNext}
              />
            </>
          )}

          {pickWho && currentStep === 3 && (
            <>
              <CreationHeader title="Who’s going?" subtitle="You can invite people any time." />
              <WhosGoingStep circles={circles} value={who} onChange={setWho} />
              <CreationFooter
                secondaryLabel="Back"
                onSecondaryPress={goBackStep}
                primaryLabel="Review"
                onPrimaryPress={handleNext}
              />
            </>
          )}

          {currentStep === REVIEW && (
          <>
            <CreationHeader title="Ready to create?" />

            <CreateTripReviewStep
              title={title}
              description={description}
              destinationName={destinationName}
              startDate={startDate}
              endDate={endDate}
            />

            {latitude && longitude ? (
              <TripVisaCard
                points={[{ latitude: Number(latitude), longitude: Number(longitude) }]}
                start={format(startDate, 'yyyy-MM-dd')}
                end={endDate ? format(endDate, 'yyyy-MM-dd') : null}
                style={{ marginTop: 14 }}
              />
            ) : null}

            <CreationFooter
              secondaryLabel="Back"
              onSecondaryPress={goBackStep}
              primaryLabel="Create Trip"
              onPrimaryPress={handleCreateTrip}
              isLoading={createTripMutation.isPending}
            />
          </>
        )}

          {currentStep === DONE && (
            <CreationSuccess
              title="Trip Created"
              primaryLabel="Go to Trip"
              onPrimaryPress={goToTripDetail}
              secondaryLabel="View All Trips"
              onSecondaryPress={goToTrips}
            >
              <CreateTripSuccessStep tripName={title.trim()} />
            </CreationSuccess>
          )}
        </View>
      </ScrollView>
    </AppScreen>
  );
}