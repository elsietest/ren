// Naming engine for ren: turns "what are you naming?" into concepts,
// scores mythological figures against them, and scores uniqueness from
// counts of existing projects. Pure functions, no DOM, so it runs in Node too.

import { TAGS, FIGURES, CULTURES } from './data.js';

export { TAGS, FIGURES, CULTURES };

// Software words → mythological concepts, with weights.
// Keys of 4+ characters match as prefixes ("authent" catches "authentication");
// shorter keys match whole words only.
const KEYWORDS = {
  // messaging & communication
  messag: { messenger: 1, connection: 0.5 },
  queue: { messenger: 1, order: 0.6, time: 0.3 },
  pubsub: { messenger: 1, connection: 0.6 },
  broker: { messenger: 1, trade: 0.4, connection: 0.6 },
  event: { messenger: 0.8, change: 0.5 },
  notif: { messenger: 1, speech: 0.4 },
  alert: { messenger: 0.8, guard: 0.6, sight: 0.4 },
  email: { messenger: 1, writing: 0.5 },
  mail: { messenger: 1, writing: 0.4 },
  chat: { speech: 1, messenger: 0.7, connection: 0.4 },
  sms: { messenger: 1 },
  webhook: { messenger: 1, connection: 0.6 },
  push: { messenger: 0.8, speed: 0.4 },
  stream: { river: 1, water: 0.6, speed: 0.4 },
  pipeline: { river: 0.7, craft: 0.5, order: 0.5 },
  voice: { speech: 1, hearing: 0.6 },
  audio: { hearing: 1, music: 0.6 },
  listen: { hearing: 1 },
  transcri: { writing: 1, hearing: 0.6, language: 0.5 },
  translat: { language: 1, speech: 0.6, bridge: 0.5 },
  i18n: { language: 1 },
  locali: { language: 1, home: 0.3 },

  // networking & connectivity
  network: { connection: 1, bridge: 0.5 },
  gateway: { gate: 1, guard: 0.5, connection: 0.5 },
  proxy: { gate: 0.8, messenger: 0.6, trickery: 0.3 },
  router: { crossroads: 1, guide: 0.8 },
  routing: { crossroads: 1, guide: 0.8 },
  route: { crossroads: 0.8, guide: 0.8, travel: 0.4 },
  dns: { guide: 1, record: 0.6, crossroads: 0.4 },
  cdn: { speed: 1, travel: 0.6, storage: 0.4 },
  edge: { gate: 0.6, speed: 0.6, travel: 0.4 },
  mesh: { connection: 1, bridge: 0.6 },
  bridge: { bridge: 1, connection: 0.8 },
  integrat: { connection: 1, bridge: 0.8 },
  connect: { connection: 1, bridge: 0.5 },
  sync: { connection: 0.8, balance: 0.5, time: 0.4 },
  api: { gate: 0.7, connection: 0.8, messenger: 0.4 },
  graphql: { connection: 0.8, knowledge: 0.4 },
  rpc: { messenger: 0.8, connection: 0.6 },
  socket: { connection: 1, speed: 0.4 },
  vpn: { protection: 0.8, gate: 0.6, connection: 0.6 },
  tunnel: { gate: 0.6, underworld: 0.4, connection: 0.6 },
  load: { balance: 0.6, strength: 0.6 },
  balanc: { balance: 1, justice: 0.4, order: 0.4 },
  scal: { strength: 0.8, change: 0.4 },
  traffic: { travel: 0.6, crossroads: 0.6, guide: 0.4 },

  // data & storage
  data: { knowledge: 0.7, record: 0.6, storage: 0.6 },
  database: { storage: 1, memory: 0.7, record: 0.7 },
  db: { storage: 1, memory: 0.6, record: 0.6 },
  postgres: { storage: 1, record: 0.6 },
  sql: { storage: 0.8, record: 0.6, knowledge: 0.3 },
  store: { storage: 1, wealth: 0.3 },
  storage: { storage: 1, memory: 0.4 },
  cache: { memory: 1, speed: 0.8, storage: 0.5 },
  session: { memory: 0.8, time: 0.4 },
  memory: { memory: 1 },
  warehouse: { storage: 1, knowledge: 0.5, wealth: 0.3 },
  lake: { water: 1, storage: 0.8 },
  bucket: { storage: 1, water: 0.4 },
  archive: { record: 1, memory: 0.8, storage: 0.7 },
  backup: { rebirth: 0.8, protection: 0.7, memory: 0.6, storage: 0.5 },
  restor: { rebirth: 1, healing: 0.6 },
  recover: { rebirth: 1, healing: 0.8 },
  snapshot: { memory: 0.8, time: 0.6, record: 0.6 },
  index: { knowledge: 0.8, record: 0.8, guide: 0.4 },
  catalog: { record: 1, knowledge: 0.6 },
  registry: { record: 1, storage: 0.6, knowledge: 0.4 },
  inventor: { record: 0.8, storage: 0.8, wealth: 0.3 },
  ledger: { record: 1, wealth: 0.6, truth: 0.5 },
  history: { record: 1, memory: 0.8, time: 0.5 },
  vault: { storage: 1, guard: 0.8, wealth: 0.6 },
  secret: { guard: 0.9, magic: 0.5, protection: 0.7 },
  key: { gate: 0.8, guard: 0.6 },
  migrat: { travel: 1, change: 0.8 },
  etl: { change: 0.8, river: 0.6, craft: 0.4 },
  transform: { change: 1, magic: 0.4 },
  convert: { change: 1 },
  compress: { strength: 0.4, magic: 0.4, storage: 0.6 },
  file: { record: 0.7, storage: 0.8 },
  upload: { travel: 0.6, storage: 0.6, sky: 0.3 },
  download: { travel: 0.6, speed: 0.4 },
  cloud: { sky: 1, storage: 0.4 },

  // search, knowledge & AI
  search: { sight: 0.8, knowledge: 0.8, hunt: 0.7, guide: 0.4 },
  find: { sight: 0.7, hunt: 0.7, guide: 0.5 },
  discover: { sight: 0.8, knowledge: 0.6, travel: 0.5 },
  query: { knowledge: 0.8, prophecy: 0.3, wisdom: 0.4 },
  recommend: { guide: 1, wisdom: 0.6, prophecy: 0.4 },
  knowledge: { knowledge: 1, wisdom: 0.6 },
  wiki: { knowledge: 1, writing: 0.6, record: 0.5 },
  docs: { writing: 1, knowledge: 0.8 },
  document: { writing: 1, record: 0.8, knowledge: 0.5 },
  learn: { knowledge: 1, wisdom: 0.8 },
  educat: { knowledge: 1, wisdom: 0.8, guide: 0.5 },
  tutor: { guide: 1, wisdom: 0.8, knowledge: 0.7 },
  ai: { wisdom: 1, knowledge: 0.8, magic: 0.4, creation: 0.3 },
  ml: { wisdom: 0.8, knowledge: 0.8, prophecy: 0.5 },
  llm: { wisdom: 0.8, speech: 0.7, language: 0.7, knowledge: 0.6 },
  model: { wisdom: 0.6, knowledge: 0.6, creation: 0.3 },
  agent: { messenger: 0.6, guide: 0.6, wisdom: 0.5 },
  assistant: { guide: 1, wisdom: 0.6, speech: 0.4 },
  copilot: { guide: 1, wisdom: 0.6, travel: 0.3 },
  predict: { prophecy: 1, wisdom: 0.6, fate: 0.4 },
  forecast: { prophecy: 1, time: 0.5, weather: 0.5 },
  classif: { order: 0.8, knowledge: 0.6, justice: 0.3 },
  vector: { knowledge: 0.6, guide: 0.5, stars: 0.3 },
  embed: { knowledge: 0.6, connection: 0.5 },
  generat: { creation: 1, magic: 0.4 },
  summar: { wisdom: 0.8, writing: 0.6, speech: 0.4 },
  nlp: { language: 1, speech: 0.6 },
  language: { language: 1, speech: 0.6 },
  vision: { sight: 1, light: 0.4 },
  image: { art: 0.8, sight: 0.6, beauty: 0.5 },
  photo: { light: 0.8, art: 0.6, sight: 0.6 },
  video: { sight: 0.8, art: 0.6, light: 0.4 },
  media: { art: 0.8, music: 0.4, sight: 0.4 },
  ocr: { sight: 1, writing: 0.8 },

  // observability & ops
  monitor: { sight: 1, guard: 0.8 },
  observ: { sight: 1, knowledge: 0.5 },
  watch: { sight: 1, guard: 0.8 },
  log: { record: 1, writing: 0.6, memory: 0.5 },
  logging: { record: 1, writing: 0.6, memory: 0.5 },
  trac: { guide: 0.6, record: 0.6, sight: 0.6, hunt: 0.4 },
  metric: { record: 0.7, order: 0.5, sight: 0.5 },
  dashboard: { sight: 1, knowledge: 0.5 },
  analyt: { knowledge: 0.8, sight: 0.8, wisdom: 0.5 },
  insight: { wisdom: 0.8, sight: 0.8 },
  report: { record: 0.8, writing: 0.6, messenger: 0.4 },
  audit: { record: 0.8, justice: 0.7, truth: 0.6, sight: 0.4 },
  incident: { chaos: 0.6, healing: 0.6, guard: 0.5 },
  oncall: { guard: 1, night: 0.5, protection: 0.5 },
  pager: { messenger: 1, night: 0.4 },
  health: { healing: 1, sight: 0.4 },
  heal: { healing: 1, rebirth: 0.5 },
  status: { sight: 0.6, messenger: 0.6 },
  uptime: { strength: 0.6, time: 0.6, guard: 0.4 },
  chaos: { chaos: 1, trickery: 0.5 },
  debug: { sight: 0.8, healing: 0.6, hunt: 0.5 },
  bug: { hunt: 0.8, healing: 0.6, chaos: 0.4 },
  error: { chaos: 0.7, healing: 0.6 },
  crash: { chaos: 0.8, rebirth: 0.5 },

  // build, deploy, infra
  build: { craft: 1, forge: 0.8, creation: 0.6 },
  compil: { forge: 0.9, craft: 0.8, language: 0.4 },
  ci: { forge: 0.9, craft: 0.7, order: 0.4 },
  cd: { travel: 0.8, speed: 0.5 },
  deploy: { travel: 1, change: 0.5, speed: 0.4 },
  release: { travel: 0.7, change: 0.6, creation: 0.4 },
  ship: { travel: 1, sea: 0.5 },
  launch: { travel: 0.8, speed: 0.6, sky: 0.4 },
  rollout: { change: 0.8, travel: 0.6 },
  rollback: { rebirth: 0.8, time: 0.7 },
  container: { storage: 0.8, protection: 0.5, travel: 0.3 },
  kubernetes: { order: 0.8, travel: 0.4, sea: 0.4, guide: 0.5 },
  k8s: { order: 0.8, sea: 0.4, guide: 0.5 },
  orchestr: { order: 1, music: 0.5, guide: 0.6 },
  cluster: { connection: 0.6, strength: 0.6, stars: 0.4 },
  infra: { strength: 0.8, earth: 0.5, craft: 0.4 },
  platform: { strength: 0.6, earth: 0.4, creation: 0.4 },
  server: { strength: 0.5, storage: 0.4, guard: 0.3 },
  serverless: { wind: 0.8, sky: 0.6, magic: 0.5 },
  terraform: { creation: 1, earth: 0.8, craft: 0.5 },
  provision: { creation: 0.8, wealth: 0.4, craft: 0.5 },
  config: { order: 1, craft: 0.4 },
  template: { craft: 0.8, creation: 0.6, order: 0.4 },
  scaffold: { craft: 0.8, creation: 0.8 },
  generator: { creation: 1, forge: 0.5 },
  package: { storage: 0.7, travel: 0.5, craft: 0.4 },
  depend: { connection: 0.8, family: 0.4 },
  supply: { trade: 0.6, travel: 0.5, protection: 0.4 },
  sbom: { record: 1, truth: 0.6, protection: 0.4 },
  version: { time: 0.8, record: 0.7, change: 0.5 },
  git: { record: 0.8, memory: 0.6, time: 0.5 },
  merge: { connection: 0.8, balance: 0.5 },
  review: { sight: 0.8, justice: 0.6, wisdom: 0.5 },
  lint: { order: 1, justice: 0.4, sight: 0.4 },
  format: { order: 1, beauty: 0.4 },
  test: { justice: 0.6, truth: 0.8, strength: 0.4 },
  validat: { truth: 1, justice: 0.6 },
  verif: { truth: 1, justice: 0.6, sight: 0.4 },
  benchmark: { speed: 0.8, strength: 0.6, record: 0.4 },
  perf: { speed: 1, strength: 0.6 },
  fast: { speed: 1 },
  speed: { speed: 1 },
  latency: { speed: 1, time: 0.6 },
  optimi: { speed: 0.8, wisdom: 0.5, craft: 0.4 },

  // security & identity
  auth: { guard: 1, gate: 0.9, protection: 0.7, truth: 0.3 },
  login: { gate: 1, guard: 0.8 },
  identity: { truth: 0.8, guard: 0.6, record: 0.5 },
  sso: { gate: 1, connection: 0.5 },
  oauth: { gate: 0.9, guard: 0.7, connection: 0.4 },
  permission: { guard: 1, gate: 0.8, order: 0.6, justice: 0.4 },
  access: { gate: 1, guard: 0.8 },
  policy: { order: 1, justice: 0.8, truth: 0.3 },
  rule: { order: 1, justice: 0.7 },
  complian: { order: 0.8, justice: 0.8, truth: 0.6 },
  govern: { order: 1, justice: 0.7, wisdom: 0.4 },
  security: { protection: 1, guard: 0.9 },
  secur: { protection: 1, guard: 0.9 },
  protect: { protection: 1, guard: 0.7 },
  firewall: { fire: 0.6, guard: 1, gate: 0.8, protection: 0.8 },
  vulnerab: { protection: 0.8, sight: 0.6, hunt: 0.5 },
  scan: { sight: 1, guard: 0.6, hunt: 0.4 },
  cve: { protection: 0.8, sight: 0.5, record: 0.5 },
  threat: { guard: 1, war: 0.5, sight: 0.5 },
  fraud: { trickery: 0.8, guard: 0.8, justice: 0.6, truth: 0.6 },
  spam: { guard: 0.8, trickery: 0.5 },
  encrypt: { magic: 0.8, guard: 0.8, language: 0.4, protection: 0.6 },
  crypt: { magic: 0.7, guard: 0.7, underworld: 0.2 },
  sign: { truth: 0.8, writing: 0.6, record: 0.4 },
  certif: { truth: 1, record: 0.5 },
  attest: { truth: 1, record: 0.6 },
  provenan: { truth: 0.8, record: 0.8, travel: 0.4 },
  harden: { strength: 1, protection: 0.8, forge: 0.5 },
  sandbox: { protection: 0.7, earth: 0.5, guard: 0.5 },
  isolat: { protection: 0.8, guard: 0.6 },
  rate: { order: 0.6, gate: 0.6, time: 0.5 },
  limit: { gate: 0.7, order: 0.7, guard: 0.4 },
  throttl: { gate: 0.7, order: 0.6, balance: 0.5 },

  // time & scheduling
  schedul: { time: 1, order: 0.6, fate: 0.3 },
  cron: { time: 1, order: 0.6 },
  calendar: { time: 1, moon: 0.4, order: 0.4 },
  timer: { time: 1 },
  clock: { time: 1 },
  time: { time: 1 },
  batch: { harvest: 0.7, time: 0.5, order: 0.5 },
  job: { craft: 0.6, time: 0.4, order: 0.4 },
  worker: { craft: 0.7, strength: 0.6 },
  workflow: { order: 0.8, river: 0.6, guide: 0.5 },
  automat: { craft: 0.8, magic: 0.5, order: 0.5 },
  bot: { craft: 0.6, messenger: 0.6, magic: 0.3 },
  night: { night: 1 },

  // flags, experiments, change
  flag: { fate: 0.7, change: 0.8, gate: 0.6 },
  feature: { creation: 0.6, change: 0.4 },
  experiment: { change: 0.8, prophecy: 0.5, fate: 0.4 },
  'a/b': { fate: 0.8, balance: 0.6 },
  toggle: { change: 1, gate: 0.6 },
  random: { luck: 1, chaos: 0.6, fate: 0.5 },
  chance: { luck: 1, fate: 0.6 },
  game: { luck: 0.7, trickery: 0.5, art: 0.5 },
  upgrade: { change: 1, rebirth: 0.6 },
  refactor: { change: 1, craft: 0.6, rebirth: 0.5 },
  rewrite: { rebirth: 1, writing: 0.4, change: 0.8 },
  renew: { rebirth: 1, change: 0.6 },
  onboard: { guide: 1, gate: 0.6, home: 0.4 },
  welcome: { home: 0.8, gate: 0.6 },
  wizard: { magic: 1, guide: 0.8 },
  magic: { magic: 1 },

  // commerce & money
  pay: { wealth: 1, trade: 0.8 },
  payment: { wealth: 1, trade: 0.8 },
  billing: { wealth: 1, record: 0.6, trade: 0.5 },
  invoice: { wealth: 0.8, record: 0.8, writing: 0.4 },
  checkout: { trade: 1, wealth: 0.7, gate: 0.4 },
  cart: { trade: 0.8, storage: 0.5 },
  commerce: { trade: 1, wealth: 0.8 },
  shop: { trade: 1, wealth: 0.6 },
  market: { trade: 1, wealth: 0.6, crossroads: 0.4 },
  pricing: { wealth: 0.8, trade: 0.8, balance: 0.4 },
  financ: { wealth: 1, record: 0.5 },
  money: { wealth: 1 },
  budget: { wealth: 0.8, balance: 0.8, order: 0.4 },
  cost: { wealth: 0.8, balance: 0.6 },
  revenue: { wealth: 1, harvest: 0.6 },
  sales: { trade: 1, wealth: 0.7, speech: 0.3 },
  crm: { connection: 0.8, record: 0.7, trade: 0.5 },
  loyalt: { family: 0.6, luck: 0.4, wealth: 0.4 },
  reward: { wealth: 0.8, luck: 0.6 },
  token: { wealth: 0.5, gate: 0.6, truth: 0.4 },

  // people & social
  profile: { truth: 0.5, record: 0.6 },
  team: { family: 0.8, connection: 0.6, strength: 0.4 },
  collab: { connection: 1, family: 0.5, craft: 0.4 },
  social: { connection: 1, speech: 0.6, family: 0.4 },
  community: { family: 1, connection: 0.8, home: 0.5 },
  forum: { speech: 1, connection: 0.6 },
  feedback: { speech: 0.8, hearing: 0.8, wisdom: 0.4 },
  survey: { hearing: 0.8, knowledge: 0.6, sight: 0.4 },
  support: { healing: 0.7, protection: 0.6, guide: 0.6 },
  help: { guide: 0.8, healing: 0.6, protection: 0.5 },
  hiring: { hunt: 0.8, family: 0.5 },
  recruit: { hunt: 0.8, family: 0.5 },
  hr: { family: 0.8, order: 0.5, home: 0.4 },
  dating: { love: 1, beauty: 0.5, fate: 0.5 },
  match: { love: 0.6, fate: 0.6, connection: 0.6 },
  family: { family: 1, home: 0.6 },
  home: { home: 1, family: 0.5 },
  kid: { family: 1, protection: 0.5 },
  pet: { animals: 1, home: 0.4 },
  medic: { healing: 1 },
  clinic: { healing: 1 },
  fitness: { strength: 1, healing: 0.5, speed: 0.4 },
  sleep: { dreams: 1, night: 0.8 },
  meditat: { balance: 1, wisdom: 0.6, dreams: 0.4 },
  wellness: { healing: 1, balance: 0.7 },

  // content & design
  design: { art: 1, beauty: 0.8, craft: 0.6 },
  ui: { beauty: 0.8, art: 0.7 },
  ux: { beauty: 0.6, guide: 0.6, art: 0.5 },
  theme: { beauty: 0.8, art: 0.6, change: 0.3 },
  font: { writing: 0.8, beauty: 0.6, art: 0.5 },
  icon: { art: 0.8, sight: 0.4 },
  color: { art: 0.8, beauty: 0.8, light: 0.5 },
  music: { music: 1, art: 0.5 },
  podcast: { speech: 1, hearing: 0.6, music: 0.3 },
  blog: { writing: 1, speech: 0.6 },
  write: { writing: 1 },
  editor: { writing: 1, craft: 0.6 },
  note: { writing: 0.8, memory: 0.8, record: 0.6 },
  cms: { writing: 0.8, storage: 0.6, record: 0.5 },
  content: { writing: 0.8, art: 0.6, creation: 0.4 },
  publish: { speech: 0.6, writing: 0.6, messenger: 0.5 },
  print: { writing: 0.8, craft: 0.6 },
  map: { guide: 1, travel: 0.8, earth: 0.6 },
  geo: { earth: 1, guide: 0.6, travel: 0.6 },
  location: { earth: 0.8, guide: 0.8 },
  navigat: { guide: 1, travel: 0.8, stars: 0.4 },
  travel: { travel: 1 },
  booking: { travel: 0.7, time: 0.6, order: 0.4 },
  logistic: { travel: 1, order: 0.7, trade: 0.5 },
  delivery: { travel: 1, messenger: 0.7, speed: 0.5 },
  fleet: { travel: 0.8, sea: 0.6, order: 0.5 },
  weather: { weather: 1, sky: 0.6, prophecy: 0.4 },
  climate: { weather: 1, earth: 0.8, nature: 0.6 },
  energy: { fire: 0.7, light: 0.7, strength: 0.6, thunder: 0.4 },
  power: { strength: 1, thunder: 0.5, fire: 0.4 },
  solar: { sun: 1, light: 0.8 },
  water: { water: 1 },
  farm: { harvest: 1, nature: 0.7, earth: 0.6 },
  agri: { harvest: 1, earth: 0.7, nature: 0.6 },
  food: { harvest: 1, home: 0.4 },
  recipe: { harvest: 0.7, craft: 0.7, home: 0.5 },
  green: { nature: 1, harvest: 0.4 },
  tree: { nature: 1, connection: 0.4 },
  graph: { connection: 1, knowledge: 0.5 },
  space: { stars: 1, sky: 0.8, travel: 0.4 },
  star: { stars: 1, light: 0.5 },
  light: { light: 1 },
  dark: { night: 1 },
  moon: { moon: 1, night: 0.5 },
  sun: { sun: 1, light: 0.6 },
  fire: { fire: 1 },
  storm: { storm: 1 },
  wind: { wind: 1 },
  sea: { sea: 1, water: 0.5 },
  ocean: { sea: 1, water: 0.5 },
  river: { river: 1, water: 0.5 },
  flow: { river: 1, water: 0.6 },
  legal: { justice: 1, order: 0.8, truth: 0.6, writing: 0.4 },
  contract: { order: 0.8, truth: 0.7, writing: 0.6, connection: 0.4 },
  law: { justice: 1, order: 0.8 },
  fair: { justice: 1, balance: 0.8 },
  trust: { truth: 1, protection: 0.6 },
  truth: { truth: 1 },
  fact: { truth: 1, knowledge: 0.6 },
  insur: { protection: 1, wealth: 0.5, fate: 0.4 },
  risk: { fate: 0.8, luck: 0.6, guard: 0.5 },
  death: { death: 1, underworld: 0.6 },
  delet: { death: 0.8, change: 0.5, underworld: 0.4 },
  purge: { death: 0.8, fire: 0.5, healing: 0.4 },
  garbage: { death: 0.6, change: 0.6, underworld: 0.4 },
  clean: { healing: 0.6, order: 0.8, water: 0.3 },
  cleanup: { order: 0.8, healing: 0.6 },
  legacy: { memory: 0.8, time: 0.7, underworld: 0.4 },
  sunset: { death: 0.6, sun: 0.5, change: 0.6 },
  deprecat: { death: 0.6, change: 0.7 },
  hidden: { night: 0.6, magic: 0.6, underworld: 0.5 },
  private: { guard: 0.8, home: 0.5, protection: 0.6 },
  privacy: { guard: 1, protection: 0.8, night: 0.3 },
  anonym: { trickery: 0.6, night: 0.6, protection: 0.6 },
  dream: { dreams: 1 },
  idea: { creation: 0.8, wisdom: 0.6, light: 0.4 },
  brainstorm: { creation: 1, storm: 0.5, wisdom: 0.4 },
  name: { language: 0.8, speech: 0.6, creation: 0.4 },
  creat: { creation: 1 },
  craft: { craft: 1 },
  forge: { forge: 1, craft: 0.6 },
  tool: { craft: 1, forge: 0.6 },
  cli: { craft: 0.7, speech: 0.5, magic: 0.4 },
  terminal: { craft: 0.6, speech: 0.5, magic: 0.4 },
  sdk: { craft: 1, connection: 0.5 },
  library: { knowledge: 0.8, storage: 0.6, record: 0.6 },
  plugin: { connection: 0.8, craft: 0.5, change: 0.4 },
  extension: { connection: 0.6, change: 0.5, strength: 0.4 },
  mobile: { travel: 0.8, speed: 0.5 },
  app: { craft: 0.5, creation: 0.4 },
  web: { connection: 0.8, craft: 0.4 },
  site: { home: 0.6, craft: 0.4 },
  portal: { gate: 1, travel: 0.6, magic: 0.4 },
  hub: { connection: 1, crossroads: 0.8, home: 0.4 },
  // everyday & domain words (so non-jargon descriptions still land)
  password: { guard: 1, magic: 0.5, truth: 0.4 },
  passkey: { gate: 1, guard: 0.8 },
  credential: { guard: 1, truth: 0.7, gate: 0.5 },
  tls: { protection: 0.9, guard: 0.7, magic: 0.4 },
  ssl: { protection: 0.9, guard: 0.7, magic: 0.4 },
  rotat: { change: 1, time: 0.6, sun: 0.3 },
  renewal: { rebirth: 1, time: 0.5 },
  lock: { guard: 1, gate: 0.8 },
  unlock: { gate: 1, magic: 0.5 },
  shield: { protection: 1, guard: 0.8 },
  task: { order: 0.8, craft: 0.7 },
  todo: { order: 0.8, memory: 0.6 },
  kanban: { order: 1, craft: 0.5, sight: 0.4 },
  board: { order: 0.6, sight: 0.5 },
  ticket: { record: 0.7, order: 0.6 },
  issue: { record: 0.6, chaos: 0.4, healing: 0.3 },
  plan: { order: 0.8, prophecy: 0.5, time: 0.5 },
  roadmap: { guide: 1, prophecy: 0.6, travel: 0.5 },
  goal: { fate: 0.5, guide: 0.5, strength: 0.4 },
  approv: { justice: 0.8, gate: 0.7, order: 0.6 },
  expense: { wealth: 0.9, record: 0.6, balance: 0.4 },
  receipt: { record: 0.9, wealth: 0.6 },
  tax: { wealth: 0.8, justice: 0.5, order: 0.4 },
  account: { record: 0.8, wealth: 0.6 },
  spend: { wealth: 1, balance: 0.5 },
  warn: { guard: 0.8, messenger: 0.6, prophecy: 0.4 },
  card: { wealth: 0.7, trade: 0.6 },
  transaction: { trade: 1, wealth: 0.7, record: 0.5 },
  gold: { wealth: 1, sun: 0.3 },
  treasure: { wealth: 1, storage: 0.7 },
  customer: { trade: 0.6, connection: 0.4 },
  invite: { gate: 0.8, messenger: 0.7, family: 0.4 },
  waitlist: { gate: 0.8, time: 0.7, order: 0.6 },
  beta: { change: 0.5, creation: 0.5, gate: 0.3 },
  remind: { memory: 1, time: 0.7, messenger: 0.5 },
  habit: { order: 0.7, time: 0.5, strength: 0.4 },
  undo: { time: 0.8, rebirth: 0.8, change: 0.5 },
  accident: { chaos: 0.7, protection: 0.5 },
  dead: { death: 1, underworld: 0.5 },
  deadline: { time: 1, fate: 0.5 },
  campaign: { messenger: 0.7, war: 0.5, speech: 0.4 },
  kill: { death: 0.8, war: 0.4 },
  zombie: { death: 0.6, rebirth: 0.6 },
  parse: { language: 0.8, knowledge: 0.6, sight: 0.4 },
  pars: { language: 0.8, knowledge: 0.6, sight: 0.4 },
  pdf: { writing: 0.8, record: 0.7 },
  code: { craft: 0.8, language: 0.7, writing: 0.5 },
  grpc: { messenger: 0.8, connection: 0.6 },
  microservice: { connection: 0.6, craft: 0.4 },
  realtime: { speed: 1, time: 0.5 },
  multiplayer: { connection: 0.8, war: 0.4, family: 0.3 },
  detect: { sight: 1, hunt: 0.7, guard: 0.5 },
  resiz: { change: 0.9, craft: 0.4 },
  wearable: { craft: 0.5, healing: 0.4 },
  kitchen: { home: 0.8, fire: 0.7, harvest: 0.5 },
  cook: { fire: 0.8, harvest: 0.6, craft: 0.5 },
  mentor: { guide: 1, wisdom: 0.9, knowledge: 0.5 },
  teach: { knowledge: 1, guide: 0.8, wisdom: 0.7 },
  senior: { wisdom: 0.7 },
  hike: { travel: 1, nature: 0.8, earth: 0.5 },
  hiking: { travel: 1, nature: 0.8, earth: 0.5 },
  trail: { travel: 0.9, guide: 0.6, nature: 0.6 },
  trip: { travel: 1 },
  mountain: { earth: 0.8, strength: 0.5 },
  camp: { nature: 0.7, fire: 0.4, travel: 0.4 },
  move: { travel: 0.7, change: 0.6 },
  playlist: { music: 1, order: 0.4 },
  song: { music: 1 },
  meeting: { connection: 0.8, speech: 0.6, time: 0.4 },
  freelanc: { craft: 0.6, travel: 0.4, wealth: 0.4 },
  garden: { nature: 1, harvest: 0.8, earth: 0.6 },
  plant: { nature: 1, harvest: 0.7 },
  seed: { harvest: 1, creation: 0.6, nature: 0.5 },
  grow: { harvest: 0.8, nature: 0.6, strength: 0.4 },
  flower: { beauty: 0.8, nature: 0.8 },
  animal: { animals: 1, nature: 0.5 },
  dog: { animals: 1, guard: 0.5, family: 0.4 },
  cat: { animals: 1, home: 0.5 },
  horse: { animals: 1, travel: 0.6, speed: 0.5 },
  bird: { animals: 1, sky: 0.7 },
  wolf: { animals: 1, hunt: 0.6, guide: 0.4 },
  fox: { animals: 1, trickery: 0.7 },
  owl: { animals: 1, wisdom: 0.8, night: 0.5 },
  raven: { animals: 1, messenger: 0.7, knowledge: 0.5 },
  snake: { animals: 1, change: 0.5, magic: 0.4 },
  serpent: { animals: 1, change: 0.5, magic: 0.4 },
  story: { speech: 0.8, writing: 0.8, memory: 0.5 },
  book: { writing: 0.8, knowledge: 0.7 },
  read: { knowledge: 0.8, writing: 0.6 },
  speak: { speech: 1 },
  talk: { speech: 1, connection: 0.4 },
  news: { messenger: 1, knowledge: 0.5 },
  feed: { messenger: 0.7, harvest: 0.4 },
  camera: { sight: 1, light: 0.6 },
  screen: { sight: 0.7, light: 0.4 },
  share: { connection: 0.9, trade: 0.4, family: 0.3 },
  friend: { connection: 0.8, love: 0.5, family: 0.5 },
  heart: { love: 0.8, healing: 0.4 },
  morning: { light: 1, sun: 0.6, time: 0.4 },
  dawn: { light: 1, sun: 0.6, time: 0.4 },
  evening: { night: 0.8, time: 0.4 },
  growth: { harvest: 0.7, strength: 0.6, change: 0.5 },
  play: { art: 0.6, luck: 0.5, trickery: 0.3 },
  puzzle: { trickery: 0.7, wisdom: 0.6 },
};

// Tag names themselves also count as keywords ("protection" → protection).
for (const tag of TAGS) {
  if (!KEYWORDS[tag]) KEYWORDS[tag] = { [tag]: 1 };
}

const KEY_LIST = Object.keys(KEYWORDS);

// Words that say what *form* a thing takes rather than what it's about.
// They still count, but only a little, so "a tool that watches spend" is
// about watching and money, not about tools.
const GENERIC = new Set([
  'tool', 'app', 'application', 'platform', 'library', 'service', 'system',
  'engine', 'server', 'framework', 'product', 'feature', 'team', 'bot', 'sdk',
  'cli', 'site', 'website', 'web', 'mobile', 'internal', 'layer', 'project',
  'solution', 'module', 'component', 'manager', 'management', 'helper',
  'utility', 'kit', 'suite', 'api', 'thing', 'new', 'simple', 'small',
]);
const GENERIC_WEIGHT = 0.2;

const STOP = new Set([
  'that', 'this', 'with', 'from', 'into', 'when', 'which', 'every', 'each',
  'your', 'their', 'them', 'they', 'have', 'make', 'using', 'used', 'between',
  'over', 'about', 'like', 'more', 'most', 'some', 'very', 'just', 'also',
  'than', 'then', 'what', 'where', 'will', 'would', 'could', 'should', 'been',
  'being', 'only', 'other', 'such', 'help', 'helps', 'want', 'need', 'lets',
  'keep', 'keeps', 'gets', 'give', 'gives', 'automatically', 'across', 'after',
  'before', 'without', 'within', 'they', 'thing', 'things', 'people', 'users',
]);

export function tokenize(text) {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/real[\s-]time/g, 'realtime')
    .match(/[a-z0-9/]+/g) || [];
}

const SUFFIXES = ['ations', 'ation', 'ments', 'ment', 'ings', 'ing', 'ers', 'ies', 'er', 'es', 'ed', 'ly', 's'];

/** Light suffix stripping: "watering" → "water", "libraries" → "library". */
export function stem(word) {
  for (const suf of SUFFIXES) {
    if (word.length - suf.length >= 3 && word.endsWith(suf)) {
      if (suf === 'ies') return word.slice(0, -3) + 'y';
      return word.slice(0, -suf.length);
    }
  }
  return word;
}

function keysFor(tok) {
  const forms = tok === stem(tok) ? [tok] : [tok, stem(tok)];
  const matched = new Set();
  for (const key of KEY_LIST) {
    for (const form of forms) {
      if (key.length >= 4 ? form.startsWith(key) : form === key) { matched.add(key); break; }
    }
  }
  // Drop keys that are prefixes of other matched keys ("log" vs "logging").
  return [...matched].filter(k => ![...matched].some(o => o !== k && o.startsWith(k)));
}

// Words from each figure's own story, for matching descriptions directly
// ("weaving" → Mokosh, "bridge" → Bifröst, "horse" → Sleipnir).
const STORY_WORDS = new Map();
function storyWords(figure) {
  let set = STORY_WORDS.get(figure.n);
  if (!set) {
    set = new Set(tokenize(figure.d).filter(w => w.length >= 4 && !STOP.has(w)).map(stem));
    STORY_WORDS.set(figure.n, set);
  }
  return set;
}

/**
 * Turn a description into weighted concepts.
 * Returns { weights: {tag: 0..1}, hits: [{word, tags}], words: [stems] }.
 */
export function conceptsFor(prompt) {
  const tokens = tokenize(prompt);
  const raw = {};
  const hits = [];
  const words = [];
  for (const tok of tokens) {
    const base = stem(tok);
    const generic = GENERIC.has(tok) || GENERIC.has(base);
    if (!generic && tok.length >= 4 && !STOP.has(tok)) words.push(base);
    const keys = keysFor(tok);
    if (!keys.length) continue;
    const scale = generic ? GENERIC_WEIGHT : 1;
    const tags = new Set();
    for (const key of keys) {
      for (const [tag, w] of Object.entries(KEYWORDS[key])) {
        raw[tag] = (raw[tag] || 0) + w * scale;
        tags.add(tag);
      }
    }
    hits.push({ word: tok, tags: [...tags] });
  }
  const max = Math.max(0, ...Object.values(raw));
  const weights = {};
  if (max > 0) for (const [t, w] of Object.entries(raw)) weights[t] = w / max;
  return { weights, hits, words: [...new Set(words)] };
}

/**
 * Relatedness 0..100 of a figure to the concepts, plus what matched.
 * A figure whose themes cover the prompt's three strongest concepts scores 100;
 * words shared with the figure's own story add a bonus.
 */
export function relatedness(figure, concepts) {
  const w = concepts.weights;
  const sorted = Object.values(w).sort((a, b) => b - a);
  const story = storyWords(figure);
  const storyHits = (concepts.words || []).filter(x => story.has(x));
  if (!sorted.length && !storyHits.length) return { score: null, matched: [], story: [] };

  let ratio = 0;
  const matched = [];
  if (sorted.length) {
    const denom = sorted.slice(0, 3).reduce((a, b) => a + b, 0);
    let raw = 0;
    for (const t of figure.t) {
      if (w[t]) { raw += w[t]; matched.push({ tag: t, weight: w[t] }); }
    }
    ratio = raw / denom;
  }
  ratio += Math.min(0.5, 0.3 * storyHits.length);
  matched.sort((a, b) => b.weight - a.weight);
  const score = Math.round(100 * Math.sqrt(Math.min(1, ratio)));
  return { score, matched: matched.map(m => m.tag), story: storyHits };
}

export function relatednessLabel(score) {
  if (score === null) return 'Pure vibes';
  if (score >= 80) return 'Spot on';
  if (score >= 55) return 'Strong link';
  if (score >= 30) return 'Loose link';
  if (score > 0) return 'A stretch';
  return 'Pure vibes';
}

/** All figures in a pool, best fit first (ties broken randomly). */
export function rank(prompt, { culture = null, exclude = new Set(), rng = Math.random } = {}) {
  const concepts = conceptsFor(prompt);
  return FIGURES
    .filter(f => (!culture || f.c === culture) && !exclude.has(f.n))
    .map(f => ({ f, r: relatedness(f, concepts), tie: rng() }))
    .sort((a, b) => ((b.r.score ?? 0) - (a.r.score ?? 0)) || (a.tie - b.tie));
}

/**
 * Pick a figure: the best remaining fit, with a little variety among names
 * that fit almost as well. Each "Another one" (names added to exclude) walks
 * further down the ranking rather than jumping to random names.
 * opts: { prompt, culture (id or null for any), exclude: Set of names, rng }
 */
export function pickName({ prompt = '', culture = null, exclude = new Set(), rng = Math.random } = {}) {
  const concepts = conceptsFor(prompt);
  let ranked = rank(prompt, { culture, exclude, rng });
  if (!ranked.length) ranked = rank(prompt, { culture, rng }); // shown them all: start over

  const best = ranked[0].r.score;
  let candidates;
  if (best === null || best === 0) {
    candidates = ranked.map(s => ({ ...s, weight: 1 }));
  } else {
    const close = ranked.filter(s => s.r.score >= best - 6).slice(0, 4);
    candidates = close.map(s => ({ ...s, weight: Math.pow(s.r.score + 5, 4) }));
  }

  const total = candidates.reduce((a, c) => a + c.weight, 0);
  let roll = rng() * total;
  for (const c of candidates) {
    roll -= c.weight;
    if (roll <= 0) return { figure: c.f, relatedness: c.r, concepts };
  }
  const last = candidates[candidates.length - 1];
  return { figure: last.f, relatedness: last.r, concepts };
}

/**
 * If the pick is a loose fit and another mythology has a clearly better one, return it.
 */
export function betterElsewhere(prompt, { culture, score, exclude = new Set(), margin = 20 } = {}) {
  // Only when the pick is a loose fit (below "Strong link").
  if (!culture || score === null || score >= 55) return null;
  const top = rank(prompt, { exclude }).find(s => s.f.c !== culture);
  if (top && top.r.score !== null && top.r.score - score >= margin) return top;
  return null;
}

export function randomCulture(rng = Math.random) {
  return CULTURES[Math.floor(rng() * CULTURES.length)].id;
}

/** ASCII, lowercase, no spaces: what a repo or package would be called. */
export function slugify(name) {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ð/g, 'd')
    .replace(/[^A-Za-z0-9]+/g, '')
    .toLowerCase();
}

/** Map a count of existing projects to 0..100, where 0 projects = 100. */
export function countScore(count) {
  return Math.max(0, Math.min(100, Math.round(100 - 20 * Math.log10(count + 1))));
}

/**
 * Combine counts into a uniqueness score.
 * counts: { github: number|null, npm: number|null, npmExact: bool|null }
 */
export function uniquenessScore({ github = null, npm = null, npmExact = null }) {
  const parts = [];
  if (github !== null) parts.push({ s: countScore(github), w: 0.6 });
  if (npm !== null) parts.push({ s: countScore(npm), w: 0.4 });
  if (!parts.length) return null;
  const wsum = parts.reduce((a, p) => a + p.w, 0);
  let score = parts.reduce((a, p) => a + p.s * p.w, 0) / wsum;
  if (npmExact) score -= 10;
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function uniquenessLabel(score) {
  if (score === null) return 'Unknown';
  if (score >= 80) return 'Rare find';
  if (score >= 60) return 'Pretty unique';
  if (score >= 40) return 'Somewhat common';
  if (score >= 20) return 'Crowded';
  return 'Everywhere';
}
