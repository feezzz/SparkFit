import { MUSCLE_GROUP_META, PRESET_EXERCISE_GUIDES } from '../data/exerciseGuides';
import type {
  Exercise,
  ExerciseCategory,
  ExerciseGuideData,
  ExerciseGuideFilter,
  ResolvedExerciseGuide,
} from '../types/fitness';

type GuideDefaults = Pick<
  ExerciseGuideData,
  'primaryMuscles' | 'secondaryMuscles' | 'motionKind' | 'setupCue'
>;

const CATEGORY_DEFAULTS: Record<ExerciseCategory, GuideDefaults & { label: string }> = {
  chest: {
    label: '胸部', primaryMuscles: ['chest'], secondaryMuscles: ['front_delts', 'triceps'],
    motionKind: 'press', setupCue: '稳住肩胛和躯干，调整手臂位置，让胸前有舒适的活动空间。',
  },
  back: {
    label: '背部', primaryMuscles: ['lats', 'upper_back'], secondaryMuscles: ['biceps', 'rear_delts'],
    motionKind: 'pull', setupCue: '脊柱保持自然弧度，收紧腹部，放松颈部和肩膀。',
  },
  legs: {
    label: '臀腿', primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings'],
    motionKind: 'squat', setupCue: '稳住骨盆，调整双腿位置，让膝盖朝向与脚尖一致。',
  },
  shoulders: {
    label: '肩部', primaryMuscles: ['side_delts', 'front_delts'], secondaryMuscles: ['upper_back'],
    motionKind: 'raise', setupCue: '放松肩颈，收紧腰腹，确认双臂能在无痛范围内活动。',
  },
  arms: {
    label: '手臂', primaryMuscles: ['biceps'], secondaryMuscles: ['forearms'],
    motionKind: 'curl', setupCue: '放松肩膀，稳住上臂，让手腕和前臂保持一条直线。',
  },
  core: {
    label: '核心', primaryMuscles: ['abs', 'obliques'], secondaryMuscles: ['glutes'],
    motionKind: 'crunch', setupCue: '稳住骨盆，轻收下腹，保持肩颈放松。',
  },
  cardio: {
    label: '有氧', primaryMuscles: ['full_cardio'], secondaryMuscles: ['quads', 'calves'],
    motionKind: 'cardio', setupCue: '确认活动空间充足，放松肩颈，从轻松的节奏开始热身。',
  },
  stretch: {
    label: '拉伸', primaryMuscles: ['glutes', 'hamstrings'], secondaryMuscles: ['lower_back'],
    motionKind: 'stretch', setupCue: '身体热起来后找好支撑，放松要拉伸的部位。',
  },
};

type GuideVariant = Partial<Omit<GuideDefaults, 'setupCue'>> & { pattern: RegExp };

const NAME_VARIANTS: Partial<Record<ExerciseCategory, GuideVariant[]>> = {
  arms: [
    { pattern: /三头|臂屈伸|下压|triceps?/i, motionKind: 'extension', primaryMuscles: ['triceps'] },
  ],
  legs: [
    {
      pattern: /硬拉|deadlift/i, motionKind: 'hinge',
      primaryMuscles: ['hamstrings', 'glutes'], secondaryMuscles: ['lower_back'],
    },
  ],
  chest: [
    { pattern: /飞鸟|夹胸|fly/i, motionKind: 'fly', secondaryMuscles: ['front_delts'] },
  ],
  shoulders: [
    {
      pattern: /推举|推肩|press/i, motionKind: 'press',
      primaryMuscles: ['front_delts', 'side_delts'], secondaryMuscles: ['triceps', 'upper_back'],
    },
  ],
  stretch: [
    { pattern: /胸|chest/i, primaryMuscles: ['chest'], secondaryMuscles: ['front_delts'] },
    {
      pattern: /肩|shoulder/i,
      primaryMuscles: ['front_delts', 'rear_delts'], secondaryMuscles: ['upper_back'],
    },
    { pattern: /背|腰|back/i, primaryMuscles: ['upper_back', 'lower_back'], secondaryMuscles: ['lats'] },
    { pattern: /小腿|calf|calves/i, primaryMuscles: ['calves'], secondaryMuscles: [] },
  ],
};

function fallbackGuide(exercise: Exercise, alternatives: Exercise[]): ResolvedExerciseGuide {
  const { id, name, category, metricType, tips } = exercise;
  const timed = metricType === 'duration';
  const stretch = category === 'stretch';
  const cardio = category === 'cardio';
  const variant = NAME_VARIANTS[category]?.find(({ pattern }) => pattern.test(name));
  const defaults = { ...CATEGORY_DEFAULTS[category], ...variant };

  const steps = [
    stretch ? '缓慢进入拉伸姿势，感到轻微牵拉就停下。'
      : cardio ? '先以轻松的速度熟悉动作，再逐渐加快。'
      : '从小幅度开始，确认支撑稳定、动作顺畅。',
    timed ? '开始计时，保持姿势稳定和呼吸顺畅，必要时提前休息。'
      : '按计划次数重复，每次都控制动作幅度和速度。',
    stretch ? '缓慢退出姿势，单侧拉伸时换边重复。'
      : cardio ? '逐渐放慢速度，呼吸平稳后再停下。'
      : '控制身体回到起始位置，放松后再开始下一组。',
  ];
  if (tips?.trim()) steps.unshift(tips.trim());

  return {
    exercise, exerciseId: id, isFallback: true,
    primaryMuscles: [...defaults.primaryMuscles],
    secondaryMuscles: [...defaults.secondaryMuscles],
    motionKind: category === 'core' && timed ? 'plank' : defaults.motionKind,
    difficulty: timed || stretch || cardio ? 1 : 2,
    setupCue: defaults.setupCue,
    steps,
    breathingCue: stretch ? '呼气时放松，保持期间自然呼吸。'
      : timed || cardio ? '保持均匀呼吸，避免憋气。' : '发力时呼气，还原时吸气。',
    commonMistakes: [
      stretch ? '避免弹震或强压到疼痛。' : '别为追求速度而失去控制。',
      timed ? '姿势开始变形时就休息，别硬撑到计时结束。' : '别为凑次数而借力或缩短动作。',
    ],
    alternatives,
    alternativeIds: alternatives.map((item) => item.id),
  };
}

// 搜索和详情共用完整动作库，筛选条件不影响替代动作的可用性。
function createGuideResolver(exercises: Exercise[]) {
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));

  return (exercise: Exercise): ResolvedExerciseGuide => {
    if (Object.prototype.hasOwnProperty.call(PRESET_EXERCISE_GUIDES, exercise.id)) {
      const guide = PRESET_EXERCISE_GUIDES[exercise.id];
      const alternatives = guide.alternativeIds.flatMap((id) => byId.get(id) ?? []);
      return { ...guide, exercise, alternatives, isFallback: false };
    }

    const alternatives: Exercise[] = [];
    for (const item of byId.values()) {
      if (item.id !== exercise.id && item.category === exercise.category) alternatives.push(item);
      if (alternatives.length === 2) break;
    }
    return fallbackGuide(exercise, alternatives);
  };
}

export function getExerciseGuide(exercise: Exercise, allExercises: Exercise[]): ResolvedExerciseGuide {
  return createGuideResolver(allExercises)(exercise);
}

export function searchExerciseGuides(
  exercises: Exercise[],
  filter: ExerciseGuideFilter = {}
): ResolvedExerciseGuide[] {
  const { category = 'all', muscle = 'all', difficulty = 'all', favoriteIds } = filter;
  const query = filter.query?.trim().toLowerCase();
  const favorites = new Set(favoriteIds);
  const resolve = createGuideResolver(exercises);

  return exercises
    .filter((exercise) => category === 'favorites'
      ? favorites.has(exercise.id)
      : category === 'all' || exercise.category === category)
    .map(resolve)
    .filter((guide) => {
      if (difficulty !== 'all' && guide.difficulty !== difficulty) return false;
      const muscles = [...guide.primaryMuscles, ...guide.secondaryMuscles];
      if (muscle !== 'all' && !muscles.includes(muscle)) return false;
      if (!query) return true;

      const { exercise } = guide;
      return [
        exercise.name, exercise.equipment, exercise.category, CATEGORY_DEFAULTS[exercise.category].label,
        exercise.tips, guide.setupCue, ...muscles.map((id) => MUSCLE_GROUP_META[id].label),
      ].some((field) => field?.toLowerCase().includes(query));
    });
}
