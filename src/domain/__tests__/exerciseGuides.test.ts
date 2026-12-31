import { describe, expect, it } from 'vitest';
import { MUSCLE_GROUP_META, PRESET_EXERCISE_GUIDES } from '../../data/exerciseGuides';
import { PRESET_EXERCISES } from '../../data/presetExercises';
import type {
  Exercise,
  ExerciseGuideData,
  ExerciseGuideFilter,
  ExerciseMotionKind,
  MuscleGroupId,
} from '../../types/fitness';
import { getExerciseGuide, searchExerciseGuides } from '../exerciseGuides';

const muscles: MuscleGroupId[] = [
  'chest', 'front_delts', 'side_delts', 'rear_delts', 'biceps', 'triceps', 'forearms',
  'lats', 'upper_back', 'lower_back', 'abs', 'obliques', 'glutes', 'quads', 'hamstrings',
  'calves', 'full_cardio',
];
const motions: ExerciseMotionKind[] = [
  'press', 'fly', 'pull', 'squat', 'hinge', 'raise', 'curl', 'extension',
  'plank', 'crunch', 'cardio', 'stretch',
];
const presets = new Map(PRESET_EXERCISES.map((exercise) => [exercise.id, exercise]));
const custom: Exercise = {
  id: 'custom_core', name: '侧桥', category: 'core', metricType: 'duration',
  defaultSets: 2, defaultDurationSec: 30, isPreset: false, createdAt: '2026-12-31T00:00:00Z',
};

function expectCompleteGuide(guide: ExerciseGuideData) {
  expect(guide.primaryMuscles.length).toBeGreaterThan(0);
  const targets = [...guide.primaryMuscles, ...guide.secondaryMuscles];
  expect(new Set(targets).size).toBe(targets.length);
  for (const muscle of targets) expect(muscles).toContain(muscle);
  expect([1, 2, 3]).toContain(guide.difficulty);
  expect(motions).toContain(guide.motionKind);
  expect([3, 4]).toContain(guide.steps.length);
  expect([2, 3]).toContain(guide.commonMistakes.length);
  for (const cue of [guide.setupCue, guide.breathingCue, ...guide.steps, ...guide.commonMistakes]) {
    expect(cue.trim()).not.toBe('');
  }
}

describe('预设百科', () => {
  it('17 个肌群都有可展示的中文标签和人体区域', () => {
    expect(Object.keys(MUSCLE_GROUP_META).sort()).toEqual([...muscles].sort());
    for (const id of muscles) {
      const meta = MUSCLE_GROUP_META[id];
      expect(meta.id).toBe(id);
      expect(meta.label).toMatch(/[一-鿿]/);
      expect(['front', 'back', 'both']).toContain(meta.region);
    }
  });

  it('预设 ID 唯一，指导库无遗漏或多余条目，覆盖全部动效', () => {
    expect(PRESET_EXERCISES).toHaveLength(37);
    expect(presets.size).toBe(37);
    expect(Object.keys(PRESET_EXERCISE_GUIDES).sort()).toEqual([...presets.keys()].sort());
    const kinds = Object.values(PRESET_EXERCISE_GUIDES).map((guide) => guide.motionKind);
    expect(new Set(kinds)).toEqual(new Set(motions));
  });

  it.each(PRESET_EXERCISES)('$id 具备完整指导，替代动作同类且可解析', (exercise) => {
    const data = PRESET_EXERCISE_GUIDES[exercise.id];
    expect(data.exerciseId).toBe(exercise.id);
    expectCompleteGuide(data);
    expect([1, 2, 3]).toContain(data.alternativeIds.length);
    expect(new Set(data.alternativeIds).size).toBe(data.alternativeIds.length);
    for (const id of data.alternativeIds) {
      expect(id).not.toBe(exercise.id);
      expect(presets.get(id)?.category).toBe(exercise.category);
    }
    expect(getExerciseGuide(exercise, PRESET_EXERCISES)).toEqual({
      ...data, exercise, isFallback: false,
      alternatives: data.alternativeIds.map((id) => presets.get(id)),
    });
  });

  it('按 ID 查找预设，仅解析当前库中存在的替代动作并使用库中名称', () => {
    const bench = { ...presets.get('ex_bench_press')!, isPreset: false };
    const pushup = { ...presets.get('ex_pushup')!, name: '改名的俯卧撑' };
    const guide = getExerciseGuide(bench, [bench, pushup]);
    expect(guide.isFallback).toBe(false);
    expect(guide.alternatives).toEqual([pushup]);
    expect(getExerciseGuide(bench, []).alternatives).toEqual([]);
  });
});

describe('自定义动作', () => {
  it('每个分类的计时和计次动作在没有提示时仍有完整指导', () => {
    const categories = new Set(PRESET_EXERCISES.map((exercise) => exercise.category));
    for (const category of categories) {
      for (const metricType of ['strength', 'duration'] as const) {
        const exercise = { ...custom, category, metricType, name: '自定义训练' };
        const guide = getExerciseGuide(exercise, [exercise]);
        expectCompleteGuide(guide);
        expect(guide.isFallback).toBe(true);
        expect(guide.exerciseId).toBe(custom.id);
        expect(guide.alternatives).toEqual([]);
        expect(guide.alternativeIds).toEqual([]);
        expect(guide.steps.join('')).toContain(metricType === 'duration' ? '计时' : '次数');
      }
    }
  });

  it('优先保留用户提示，同类替代最多两个，排除自身和重复 ID', () => {
    const exercise = { ...custom, tips: '  让髋部离地  ' };
    const other = { ...custom, id: 'other' };
    const guide = getExerciseGuide(exercise, [exercise, other, other, ...PRESET_EXERCISES]);
    expect(guide.steps[0]).toBe('让髋部离地');
    expect(guide.motionKind).toBe('plank');
    expect(guide.primaryMuscles).toContain('obliques');
    expect(guide.alternatives).toEqual([other, presets.get('ex_plank')]);
    expect(guide.alternativeIds).toEqual(['other', 'ex_plank']);
  });

  it('按分类、名称和计量方式选择指导，忽略空白提示', () => {
    const strength = { ...custom, metricType: 'strength' as const, name: '交替卷腹', tips: '  ' };
    expect(getExerciseGuide(strength, []).motionKind).toBe('crunch');
    expect(getExerciseGuide({ ...custom, category: 'cardio' }, []).motionKind).toBe('cardio');
    expect(getExerciseGuide({ ...custom, category: 'stretch' }, []).motionKind).toBe('stretch');
    const arms = getExerciseGuide({ ...strength, category: 'arms', name: '弹力带三头下压' }, []);
    expectCompleteGuide(arms);
    expect(arms.primaryMuscles).toContain('triceps');
    expect(arms.motionKind).toBe('extension');
  });

  it('自定义 ID 与对象原型属性同名时仍使用兜底', () => {
    expect(getExerciseGuide({ ...custom, id: 'constructor' }, []).isFallback).toBe(true);
  });

  it('自定义胸肩拉伸匹配上肢肌群，不会出现在腿后侧筛选中', () => {
    const stretch: Exercise = { ...custom, category: 'stretch', name: '门框胸肩拉伸' };
    const guide = getExerciseGuide(stretch, []);
    expect(guide.motionKind).toBe('stretch');
    expect(guide.primaryMuscles).toContain('chest');
    expect(guide.secondaryMuscles).toContain('front_delts');
    expect(searchExerciseGuides([stretch], { muscle: 'hamstrings' })).toEqual([]);
  });
});

describe('动作库检索', () => {
  const library = [custom, ...PRESET_EXERCISES];
  function ids(filter?: ExerciseGuideFilter) {
    return searchExerciseGuides(library, filter).map((guide) => guide.exerciseId);
  }

  it('无条件和全部选项都保留原库顺序，收藏列表本身不限制结果', () => {
    const expected = library.map((exercise) => exercise.id);
    expect(ids()).toEqual(expected);
    expect(ids({
      category: 'all', difficulty: 'all', muscle: 'all', query: '  ', favoriteIds: [custom.id],
    })).toEqual(expected);
    expect(searchExerciseGuides([])).toEqual([]);
  });

  it('匹配主练及协同肌群，并取分类、肌群、难度、关键词的交集', () => {
    expect(ids({ category: 'chest', muscle: 'triceps' })).toEqual([
      'ex_bench_press', 'ex_incline_db_press', 'ex_pushup',
    ]);
    expect(ids({ category: 'back', muscle: 'lats', difficulty: 3 })).toEqual([
      'ex_pullup', 'ex_barbell_row',
    ]);
    expect(ids({ category: 'back', muscle: 'lats', difficulty: 3, query: '杠铃' }))
      .toEqual(['ex_barbell_row']);
    expect(ids({ category: 'back', muscle: 'quads' })).toEqual([]);
  });

  it('空收藏无结果，收藏可组合其他条件，替代项仍来自整个库', () => {
    expect(ids({ category: 'favorites' })).toEqual([]);
    const favoriteIds = ['missing', 'ex_plank', custom.id, 'ex_plank', 'ex_pullup'];
    expect(ids({ category: 'favorites', favoriteIds })).toEqual([custom.id, 'ex_pullup', 'ex_plank']);
    const results = searchExerciseGuides(library, {
      category: 'favorites', favoriteIds, muscle: 'obliques', difficulty: 1, query: '支撑',
    });
    expect(results.map((guide) => guide.exerciseId)).toEqual(['ex_plank']);
    expect(results[0].alternatives).toContainEqual(presets.get('ex_dead_bug'));
    expect(results[0]).toEqual(getExerciseGuide(presets.get('ex_plank')!, library));
  });

  it('关键词覆盖名称、器材、中英文分类、主练与协同肌群、准备姿势和提示', () => {
    expect(ids({ query: '  hiIT  ' })).toEqual(['ex_burpee']);
    expect(ids({ query: '药球' })).toEqual(['ex_russian_twist']);
    expect(ids({ query: '臀腿' })).toEqual(ids({ category: 'legs' }));
    expect(ids({ query: ' LeGs ' })).toEqual(ids({ category: 'legs' }));
    expect(ids({ query: '背阔肌' })).toContain('ex_pullup');
    expect(ids({ query: '三角肌前束' })).toContain('ex_bench_press');
    expect(ids({ query: '双眼在杠下' })).toEqual(['ex_bench_press']);
    expect(ids({ query: '中缝挤压感' })).toEqual(['ex_cable_crossover']);
    expect(ids({ query: '不存在的关键词' })).toEqual([]);
    const [guide] = searchExerciseGuides(library, { category: 'core', query: '侧桥' });
    expect(guide.isFallback).toBe(true);
    expect(guide.exercise).toBe(custom);
  });
});
