export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';
export type GameOutcome = 'none' | 'victory' | 'defeat';

export type BiomeId =
  | 'village'
  | 'cedar_forest'
  | 'valley_waterfall'
  | 'snow_mountains'
  | 'fog_region'
  | 'underground_caves'
  | 'ancient_city';

export type EquipmentId =
  | 'lantern'
  | 'pulse'
  | 'fog_mask'
  | 'detector'
  | 'flashlight'
  | 'amulet';

export interface EquipmentMeta {
  id: EquipmentId;
  slot: number;
  name: string;
  shortRole: string;
  description: string;
  keyHint: string;
  activeMode: 'toggle' | 'trigger' | 'passive';
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'resource' | 'key_item' | 'clue';
  quantity: number;
  description: string;
  effectText?: string;
}

export interface SurvivalState {
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  temperature: number; // °C: 37 normal, < 34 cold warning, < 31 hypothermia damage
  pulseCooldown: number;
  pulseMaxCooldown: number;
  battery: number; // 0..100 for flashlight/detector
  inSafeZone: boolean;
  fogExposure: number; // 0..1
  dread: number; // 0..1 psychological horror tension
  equipped: EquipmentId;
  lanternOn: boolean;
  maskOn: boolean;
  flashlightOn: boolean;
  detectorOn: boolean;
  amuletEquipped: boolean;
  unlockedEquipment: EquipmentId[];
}

export type CreatureArchetype =
  | 'forest_guardian'
  | 'cave_dweller'
  | 'fog_shadow'
  | 'snow_stalker'
  | 'ancient_mutant';

export type StealthStatus = 'hidden' | 'caution' | 'hunted';
export type CreatureAIState =
  | 'idle'
  | 'patrol'
  | 'investigate'
  | 'detect'
  | 'chase'
  | 'telegraph'
  | 'attack'
  | 'stunned'
  | 'search'
  | 'return'
  | 'banished';

export interface Vec2 {
  x: number;
  z: number;
}

export interface CreatureState {
  id: string;
  name: string;
  archetype: CreatureArchetype;
  biome: BiomeId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  homeX: number;
  homeZ: number;
  patrolPoints: Vec2[];
  patrolIndex: number;
  state: CreatureAIState;
  stateTimer: number;
  alertLevel: number; // 0..1
  stunTimer: number;
  attackCooldown: number;
  investigateX: number;
  investigateZ: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  telegraphProgress: number; // 0..1
  speed: number;
  sightRange: number;
  hearingRange: number;
  attackRange: number;
  damage: number;
  hasAttackToken: boolean;
}

export type PuzzleId =
  | 'village_hidden_door'
  | 'forest_light_mirrors'
  | 'valley_water_sluices'
  | 'snow_sound_chimes'
  | 'fog_beacon_runes'
  | 'cave_tifinagh_lock'
  | 'city_amanar_seal';

export interface PuzzleProgress {
  solved: Record<PuzzleId, boolean>;
  villageDoorOpen: boolean;
  caveGateOpen: boolean;
  mirrors: number[]; // angles 0..3 (target [1, 2, 0])
  sluices: number[]; // flow levels 0..3 (target sum=6 & [2, 3, 1])
  chimeInput: number[]; // target [2, 0, 3, 1]
  fogBeacons: boolean[]; // 3 world beacons
  tifinaghSlots: number[]; // 4 slots indexing ['ⴰ','ⵎ','ⵏ','ⵔ','ⵜ'] -> target [0, 1, 2, 3] (A-M-N-R)
  cityConduits: boolean[]; // 3 subterranean seal conduits
}

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export type WeatherCondition = 'clear_dusk' | 'mist' | 'rain' | 'snow';

export type LightingCycleMode = 'dynamic' | 'dawn' | 'day' | 'dusk' | 'night';

export interface GameSettings {
  graphicsQuality: GraphicsQuality;
  lightingCycle: LightingCycleMode;
  masterVolume: number; // 0..1
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  mouseSensitivity: number; // 0.3..1.8
  invertY: boolean;
  muted: boolean;
}

export type EndingType = 'none' | 'standard_seal' | 'true_awakening';

export type ShrineId = 'shrine_cedar' | 'shrine_waterfall' | 'shrine_snow';

export interface StoryFlags {
  metTaslit: boolean;
  metAksel: boolean;
  metGuardian: boolean;
  metIdir: boolean;
  foundClues: string[];
  visitedBiomes: BiomeId[];
  openedDoors: string[];
  discoveredShrines: ShrineId[];
  litBraziers: string[];
  openedChests: string[];
  playedCinematics: string[];
}

export interface SavePayload {
  version: number;
  savedAt: string;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  elapsedSeconds: number;
  survival: SurvivalState;
  inventory: InventoryItem[];
  puzzles: PuzzleProgress;
  story: StoryFlags;
}

export interface InteractableHint {
  id: string;
  label: string;
  sublabel?: string;
  kind: 'npc' | 'clue' | 'puzzle' | 'hearth' | 'pickup' | 'door' | 'conduit' | 'shrine' | 'brazier' | 'chest' | 'climb';
  distance: number;
}

export interface DialogueNode {
  id: string;
  speaker: string;
  role: string;
  text: string;
  culturalNote?: string;
  choices: {
    label: string;
    nextId: string | null;
    grantEquipment?: EquipmentId;
    grantItem?: InventoryItem;
    setFlag?: keyof Pick<StoryFlags, 'metTaslit' | 'metAksel' | 'metGuardian' | 'metIdir'>;
  }[];
}

export interface CinematicCaption {
  id: string;
  title: string;
  speaker?: string;
  text: string;
  progress: number; // 0..1
}

export interface HudSnapshot {
  phase: GamePhase;
  outcome: GameOutcome;
  endingType: EndingType;
  biome: BiomeId;
  biomeTitle: string;
  biomeAmazigh: string;
  weatherLabel: string;
  weatherVisibility: number;
  windStrength: number;
  altitudeMeters: number;
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  temperature: number;
  battery: number;
  pulseCooldown: number;
  pulseMaxCooldown: number;
  inSafeZone: boolean;
  fogExposure: number;
  dread: number;
  crouching: boolean;
  sprinting: boolean;
  isClimbing: boolean;
  equipped: EquipmentId;
  lanternOn: boolean;
  maskOn: boolean;
  flashlightOn: boolean;
  detectorOn: boolean;
  amuletEquipped: boolean;
  unlockedEquipment: EquipmentId[];
  playerX: number;
  playerZ: number;
  playerYaw: number;
  objectiveTitle: string;
  objectiveDetail: string;
  sealsSolved: number;
  sealsTotal: number;
  cluesFound: number;
  cluesTotal: number;
  shrinesFound: number;
  shrinesTotal: number;
  braziersLit: number;
  braziersTotal: number;
  chestsOpened: number;
  chestsTotal: number;
  regionsVisited: number;
  elapsedSeconds: number;
  damageFlash: number;
  nearestInteractable: InteractableHint | null;
  climbPrompt: string | null;
  cinematicCaption: CinematicCaption | null;
  detectorPingStrength: number; // 0..1
  detectorTargetAngle: number | null;
  detectorTargetDistance?: number | null;
  detectorTargetKind?: 'shrine' | 'clue' | 'creature' | null;
  nearbyThreatLevel: number; // 0..1
  nearbyThreatName: string | null;
  stealthStatus?: StealthStatus;
  creatureRadar: { x: number; z: number; state: CreatureAIState; archetype: CreatureArchetype }[];
  noticeText: string | null;
  activeInteriorName: string | null;
  timeOfDayText: string;
  lightingPhaseLabel: string;
  worldEventLabel: string | null;
  avgFrameMs?: number;
  slopeStaminaMult?: number;
}

export const EQUIPMENT_CATALOG: EquipmentMeta[] = [
  {
    id: 'lantern',
    slot: 1,
    name: 'فانوس الاستكشاف',
    shortRole: 'دفء · يكشف النقوش',
    description:
      'فانوس نحاسي عتيق يعمل بالزيت والمعادن من منزل عائلة أيور؛ يقي من برد الجبال القارس ويُظهر نقوش التيفيناغ الخفية.',
    keyHint: '1',
    activeMode: 'toggle',
  },
  {
    id: 'pulse',
    slot: 2,
    name: 'النبضة الدفاعية',
    shortRole: 'تُشلّ المخلوقات (F)',
    description:
      'مرنان برونزي صوتي مضبوط على ترددات الكهوف. اضغط F لإطلاق موجة صدمة تُشلّ المخلوقات العدائية وتُبطل هجماتها.',
    keyHint: '2',
    activeMode: 'trigger',
  },
  {
    id: 'fog_mask',
    slot: 3,
    name: 'قناع الضباب',
    shortRole: 'يُنقّي الضباب السام',
    description:
      'قناع جلدي مزوّد بفحم خشب الأرز صنعه أكسل؛ يُحيّد الأبواغ الخانقة في إقليم الضباب ويُحسّن الرؤية.',
    keyHint: '3',
    activeMode: 'toggle',
  },
  {
    id: 'detector',
    slot: 4,
    name: 'كاشف الآثار',
    shortRole: 'يتعقّب الدلائل والأخطار',
    description:
      'بوصلة نحاسية مغناطيسية تنبض بسرعة متزايدة عند الاقتراب من الأدلة الخفية والأختام والمخلوقات الشاذة.',
    keyHint: '4',
    activeMode: 'toggle',
  },
  {
    id: 'flashlight',
    slot: 5,
    name: 'كشاف الإشارة',
    shortRole: 'شعاع بعيد · يصدّ الظل',
    description:
      'مصباح استكشاف جبلي عالي الشدة يشقّ ظلام الكهوف العميقة ويجبر ظل الضباب على التراجع عند توجيهه إليه.',
    keyHint: '5',
    activeMode: 'toggle',
  },
  {
    id: 'amulet',
    slot: 6,
    name: 'التميمة الواقية',
    shortRole: 'حماية من البرد والأذى',
    description:
      'تميمة عائلية من الفضة والعنبر مستوحاة من صياغة الأطلس المتوسط؛ تُخفّف ضرر المخلوقات وتُبطئ هبوط الحرارة.',
    keyHint: '6',
    activeMode: 'passive',
  },
];
