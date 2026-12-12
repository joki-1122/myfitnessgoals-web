export enum MuscleGroup {
  Abdominals = 'abdominals',
  Shoulders = 'shoulders',
  Biceps = 'biceps',
  Triceps = 'triceps',
  Forearms = 'forearms',
  Quadriceps = 'quadriceps',
  Hamstrings = 'hamstrings',
  Calves = 'calves',
  Glutes = 'glutes',
  Abductors = 'abductors',
  Adductors = 'adductors',
  Lats = 'lats',
  UpperBack = 'upper_back',
  Traps = 'traps',
  LowerBack = 'lower_back',
  Chest = 'chest',
  Cardio = 'cardio',
  Neck = 'neck',
  FullBody = 'full_body',
  Other = 'other',
}

export enum Equipment {
  None = 'none',
  Barbell = 'barbell',
  Dumbbell = 'dumbbell',
  Kettlebell = 'kettlebell',
  Machine = 'machine',
  Plate = 'plate',
  ResistanceBand = 'resistance_band',
  Suspension = 'suspension',
  Other = 'other',
}

export enum SetType {
  WarmUp = 'Warm up',
  Normal = 'Normal',
  Failure = 'Failure',
  Drop = 'Drop',
}

export enum ExerciseModality {
  WeightAndReps = 'weight_and_reps',
  BodyweightReps = 'bodyweight_reps',
  WeightedBodyweight = 'weighted_bodyweight',
  AssistedBodyweight = 'assisted_bodyweight',
  Duration = 'duration',
  DurationAndWeight = 'duration_and_weight',
  DistanceAndDuration = 'distance_and_duration',
  WeightAndDistance = 'weight_and_distance',
}
