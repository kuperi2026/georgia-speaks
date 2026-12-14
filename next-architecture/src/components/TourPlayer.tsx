"use client";

import { useEffect, useRef, useState } from "react";
import {
  distanceMeters,
  downloadTourAudio,
  getOfflineAudio,
  audioCacheId,
  watchPosition,
  type AudioJob,
  type Coordinates,
} from "@/lib/geofencing";
import type { Language, Route, StoryPoint } from "@/lib/supabase";

type Props = {
  route: Route;
  storyPoints: StoryPoint[];
  audio: AudioJob[];
  lang: Language;
  entitled: boolean;
  cacheScope: string;
  enableSimulation: boolean;
  upgradeHref?: string;
  refreshAudio?: () => Promise<AudioJob[]>;
  watchGps?:boolean;
};

type Phase = "idle" | "downloading" | "running" | "paused";
type Halt = () => Promise<void>;

const messages = {
  en: {
    start: "Start tour", stop: "End session", reset: "Start a new session",
    pause: "Pause tour", resume: "Resume tour", cancel: "Cancel download",
    next: "Simulate next stop", loading: "Downloading offline audio",
    ready: "Tour ready. Stories play as you approach.", idle: "Download before leaving mobile coverage.",
    offlineError: "Some required audio could not be saved. Check your connection and try again.",
    gpsError: "Location is unavailable or permission was denied. Use simulation when enabled.",
    playError: "Automatic playback was blocked. Press Play story to continue.",
    audioError: "The offline recording is missing. End the session and download again.",
    clip: "Recording progress", route: "Stories heard", waiting: "Waiting for the next story",
    trip: "Tour", play: "Play story", paused: "Tour paused",
    locked: "This story is part of the full tour", upgrade: "View upgrade options", close: "Close",
    unavailable: "Purchasing is not configured for this tour.", driver: "Drivers: set up the tour while parked.",
  },
  ka: {
    start: "ტურის დაწყება", stop: "სესიის დასრულება", reset: "ახალი სესია",
    pause: "ტურის შეჩერება", resume: "ტურის გაგრძელება", cancel: "ჩამოტვირთვის გაუქმება",
    next: "შემდეგი გაჩერების სიმულაცია", loading: "აუდიო იტვირთება ოფლაინ მოსასმენად",
    ready: "ტური მზადაა. ამბები მიახლოებისას ჩაირთვება.", idle: "ჩამოტვირთე, სანამ ინტერნეტი გაქვს.",
    offlineError: "ზოგი აუდიო ვერ შეინახა. გადაამოწმე ინტერნეტი და სცადე თავიდან.",
    gpsError: "მდებარეობა ვერ განისაზღვრა ან წვდომა აკრძალულია. თუ ხელმისაწვდომია, გამოიყენე სიმულაცია.",
    playError: "ავტომატური დაკვრა დაიბლოკა. გასაგრძელებლად დააჭირე „ამბის მოსმენა“.",
    audioError: "ჩანაწერი მოწყობილობაზე არ არის. დაასრულე სესია და ჩამოტვირთე თავიდან.",
    clip: "ჩანაწერის პროგრესი", route: "მოსმენილი ამბები", waiting: "ველოდებით შემდეგ ამბავს",
    trip: "ტური", play: "ამბის მოსმენა", paused: "ტური შეჩერებულია",
    locked: "ეს ამბავი სრულ ტურშია", upgrade: "ტურის შეძენის პირობები", close: "დახურვა",
    unavailable: "ამ ტურის შეძენა ჯერ არ არის ჩართული.", driver: "მძღოლმა ტური გაჩერებულ მანქანაში უნდა მოამზადოს.",
  },
  ru: {
    start: "Начать тур", stop: "Завершить сеанс", reset: "Новый сеанс",
    pause: "Пауза тура", resume: "Продолжить тур", cancel: "Отменить загрузку",
    next: "Имитировать следующую остановку", loading: "Загрузка аудио для офлайн-тура",
    ready: "Тур готов. Рассказы включатся при приближении.", idle: "Загрузите аудио, пока есть интернет.",
    offlineError: "Не удалось сохранить все записи. Проверьте сеть и повторите попытку.",
    gpsError: "Геопозиция недоступна или не разрешена. Используйте симуляцию, если она включена.",
    playError: "Автозапуск заблокирован. Чтобы продолжить, нажмите «Слушать рассказ».",
    audioError: "Запись отсутствует на устройстве. Завершите сеанс и загрузите аудио снова.",
    clip: "Ход воспроизведения", route: "Прослушано", waiting: "Ожидание следующего рассказа",
    trip: "Тур", play: "Слушать рассказ", paused: "Тур на паузе",
    locked: "Этот рассказ входит в полный тур", upgrade: "Условия доступа", close: "Закрыть",
    unavailable: "Покупка для этого тура ещё не настроена.", driver: "Водителю следует настроить тур на парковке.",
  },
  fr: {
    start: "Démarrer le circuit", stop: "Terminer la session", reset: "Nouvelle session",
    pause: "Mettre en pause", resume: "Reprendre le circuit", cancel: "Annuler le téléchargement",
    next: "Simuler le prochain arrêt", loading: "Téléchargement des pistes hors ligne",
    ready: "Circuit prêt. Les récits se déclenchent à votre approche.", idle: "Téléchargez les pistes avant de perdre la connexion.",
    offlineError: "Certaines pistes n’ont pas été enregistrées. Vérifiez la connexion et réessayez.",
    gpsError: "Position indisponible ou accès refusé. Utilisez la simulation si elle est activée.",
    playError: "La lecture automatique est bloquée. Appuyez sur « Écouter le récit ».",
    audioError: "La piste n’est pas disponible hors ligne. Terminez la session puis retéléchargez-la.",
    clip: "Progression de la piste", route: "Récits écoutés", waiting: "En attente du prochain récit",
    trip: "Circuit", play: "Écouter le récit", paused: "Circuit en pause",
    locked: "Ce récit fait partie du circuit complet", upgrade: "Voir les options d’accès", close: "Fermer",
    unavailable: "L’achat n’est pas configuré pour ce circuit.", driver: "Conducteurs : configurez le circuit à l’arrêt.",
  },
} as const;

// A silent sample arms the same HTMLAudioElement during a real user gesture.
const silentWav = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAAAA";
const control = "min-h-12 rounded-xl px-4 py-2 font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300";
const secondary = control + " border border-slate-500 bg-slate-900 text-white";
const primary = control + " bg-amber-300 text-slate-950 hover:bg-amber-200";
const format = (seconds: number) => {
  const t = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
};

function safeUpgrade(href?: string) {
  if (!href) return;
  if (href.startsWith("/") && !href.startsWith("//") && !href.includes("\\")) return href;
  try {
    const url = new URL(href);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch { /* Invalid URLs are not offered. */ }
}

export default function TourPlayer(props: Props) {
  const { route, storyPoints, audio, lang, entitled, cacheScope, enableSimulation, upgradeHref, refreshAudio, watchGps=true } = props;
  const t = messages[lang];
  const ordered = [...storyPoints].sort((a, b) => a.sort_order - b.sort_order);
  const latest = useRef({ t, ordered, entitled, audio, cacheScope });
  latest.current = { t, ordered, entitled, audio, cacheScope };

  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const generation = useRef(0);
  const abort = useRef<AbortController | null>(null);
  const halt = useRef<Halt | null>(null);
  const watchGeneration=useRef(0);
  const element = useRef<HTMLAudioElement | null>(null);
  const objectUrl = useRef<string | null>(null);
  const heard = useRef(new Set<string>());
  const pending = useRef<string[]>([]);
  const locked = useRef(new Set<string>());
  const currentRef = useRef<StoryPoint | null>(null);
  const busy = useRef(false);
  const [current, setCurrent] = useState<StoryPoint | null>(null);
  const [gate, setGate] = useState<StoryPoint | null>(null);
  const dialog = useRef<HTMLDialogElement | null>(null);
  const [heardCount, setHeardCount] = useState(0);
  const [wasStarted, setWasStarted] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [timeline, setTimeline] = useState({ at: 0, total: 0 });
  const [notice, setNotice] = useState("");
  const [needsPlay, setNeedsPlay] = useState(false);

  function move(next: Phase) { phaseRef.current = next; setPhase(next); }

  function releaseMedia() {
    const player = element.current;
    player?.pause();
    player?.removeAttribute("src");
    player?.load();
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
  }

  function shutdown() {
    generation.current++;
    abort.current?.abort();
    abort.current = null;
    stopWatcher();
    releaseMedia();
    pending.current = [];
    busy.current = false;
    currentRef.current = null;
  }

  // Changing the account, route, or language makes the previous watcher and media stale.
  useEffect(() => () => { shutdown(); }, [cacheScope, route.id, lang]);
  useEffect(() => {
    phaseRef.current = "idle";
    heard.current.clear();
    locked.current.clear();
    setPhase("idle");
    setCurrent(null);
    setGate(null);
    setNotice("");
    setHeardCount(0);
    setWasStarted(false);
    setTimeline({ at: 0, total: 0 });
    setNeedsPlay(false);
  }, [cacheScope, route.id, lang]);
  useEffect(() => {
    const modal = dialog.current;
    if (gate && modal && !modal.open) modal.showModal();
  }, [gate]);

  function playNow() {
    const player = element.current;
    if (!player || !currentRef.current || !objectUrl.current) return;
    const epoch = generation.current;
    void player.play().then(() => {
      if (epoch === generation.current) setNeedsPlay(false);
    }).catch(() => {
      if (epoch !== generation.current || phaseRef.current !== "running") return;
      setNeedsPlay(true);
      setNotice(latest.current.t.playError);
    });
  }

  async function drain() {
    if (busy.current || currentRef.current || phaseRef.current !== "running") return;
    const id = pending.current.shift();
    if (!id) return;
    const state = latest.current;
    const point = state.ordered.find((x) => x.id === id);
    if (!point || heard.current.has(id)) { void drain(); return; }
    if (!state.entitled && !point.is_free_preview) {
      if (!locked.current.has(id)) {
        locked.current.add(id);
        setGate((active) => active ?? point);
      }
      void drain();
      return;
    }

    const epoch = generation.current;
    busy.current = true;
    try {
      const clip = await getOfflineAudio(state.cacheScope,audioCacheId(id,state.audio.find(job=>job.id===id)?.revision));
      if (epoch !== generation.current) return;
      if (phaseRef.current !== "running") {
        pending.current.unshift(id);
        return;
      }
      const player = element.current;
      if (!clip || !player) { setNotice(state.t.audioError); return; }
      releaseMedia();
      objectUrl.current = URL.createObjectURL(clip);
      currentRef.current = point;
      setCurrent(point);
      setTimeline({ at: 0, total: 0 });
      setNeedsPlay(false);
      player.src = objectUrl.current;
      playNow();
    } catch {
      if (epoch === generation.current) setNotice(state.t.audioError);
    } finally {
      if (epoch === generation.current) {
        busy.current = false;
        if (!currentRef.current && phaseRef.current === "running" && pending.current.length)
          void drain();
      }
    }
  }

  function consider(position: Coordinates) {
    if (phaseRef.current !== "running") return;
    if (!Number.isFinite(position.latitude) || !Number.isFinite(position.longitude)) return;
    const accuracy = position.accuracy;
    if (typeof accuracy === "number" && (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 120)) return;
    const available = latest.current.ordered.filter((point) =>
      !heard.current.has(point.id) && !locked.current.has(point.id) &&
      point.id !== currentRef.current?.id && !pending.current.includes(point.id));
    const candidate = available
      .map((point) => ({ point, distance: distanceMeters(position, point) }))
      .filter(({ point, distance }) => distance + (accuracy ?? 0) <= point.trigger_radius_meters)
      .sort((a, b) => a.distance - b.distance || a.point.sort_order - b.point.sort_order)[0];
    if (!candidate) return;
    pending.current.push(candidate.point.id);
    void drain();
  }

  function stopWatcher(){
    watchGeneration.current++;
    const unsubscribe=halt.current;
    halt.current=null;
    if(unsubscribe)void unsubscribe().catch(()=>{});
  }
  async function activateWatcher(epoch: number) {
    if(!watchGps)return;
    const watcher=++watchGeneration.current;
    try {
      const unsubscribe = await watchPosition(
        (position) => { if (epoch === generation.current&&watcher===watchGeneration.current) consider(position); },
        () => { if (epoch === generation.current) setNotice(latest.current.t.gpsError); },
      );
      if (epoch !== generation.current||watcher!==watchGeneration.current||phaseRef.current!=="running") await unsubscribe().catch(() => {});
      else halt.current = unsubscribe;
    } catch {
      if (epoch === generation.current) setNotice(latest.current.t.gpsError);
    }
  }

  function armAudio() {
    const player = element.current;
    if (!player || currentRef.current || objectUrl.current) return;
    player.src = silentWav;
    void player.play().catch(() => { /* The later Play story button is the fallback. */ });
  }

  async function startSession(reset: boolean) {
    if (phaseRef.current !== "idle") return;
    shutdown();
    if (reset) {
      heard.current.clear();
      locked.current.clear();
      setHeardCount(0);
    }
    const state = latest.current;
    const playable = state.ordered.filter((point) => state.entitled || point.is_free_preview);
    if (!playable.length) {setNotice(state.t.offlineError);return;}
    armAudio();
    const epoch = generation.current;
    abort.current = new AbortController();
    const signal = abort.current.signal;
    setCurrent(null);
    setGate(null);
    setTimeline({ at: 0, total: 0 });
    setNeedsPlay(false);
    setNotice("");
    setProgress({ done: 0, total: playable.length });
    move("downloading");
    try {
      const byId = new Map(state.audio.map(x=>[x.id,x]));
      const cached = await Promise.all(playable.map(p=>getOfflineAudio(state.cacheScope,audioCacheId(p.id,byId.get(p.id)?.revision))));
      signal.throwIfAborted();
      if (cached.some(x=>!x)&&refreshAudio&&navigator.onLine) {
        const fresh=await refreshAudio();
        for(const job of fresh)byId.set(job.id,{...job,revision:byId.get(job.id)?.revision});
      }
      signal.throwIfAborted();
      const jobs=playable.map((p,i)=>cached[i]?{id:p.id,url:"",revision:byId.get(p.id)?.revision}:byId.get(p.id));
      if (jobs.some(x=>!x)) throw new Error("Unpublished track");
      await downloadTourAudio(state.cacheScope, jobs as AudioJob[], signal, (done, total) => {
        if (epoch === generation.current) setProgress({ done, total });
      });
      if (epoch !== generation.current || signal.aborted) return;
      abort.current = null;
      setWasStarted(true);
      move("running");
      void activateWatcher(epoch);
    } catch {
      if (epoch !== generation.current) return;
      shutdown();
      move("idle");
      setNotice(state.t.offlineError);
    }
  }

  function pauseTour() {
    move("paused");
    stopWatcher();
    element.current?.pause();
  }

  function resumeTour() {
    move("running");
    void activateWatcher(generation.current);
    if (objectUrl.current) playNow();
    else { armAudio(); void drain(); }
  }

  function endTour() {
    shutdown();
    setCurrent(null);
    setGate(null);
    setNeedsPlay(false);
    setTimeline({ at: 0, total: 0 });
    setNotice("");
    move("idle");
  }

  function simulateNext() {
    if (!enableSimulation || phaseRef.current !== "running") return;
    const next = latest.current.ordered.find((point) =>
      !heard.current.has(point.id) && !locked.current.has(point.id) &&
      point.id !== currentRef.current?.id && !pending.current.includes(point.id));
    if (next) {
      if (!currentRef.current && !busy.current) armAudio();
      pending.current.push(next.id);
      void drain();
    }
  }

  function finished() {
    const point = currentRef.current;
    if (!point || !objectUrl.current) return; // Ignore the silent primer.
    heard.current.add(point.id);
    currentRef.current = null;
    setHeardCount(heard.current.size);
    setNeedsPlay(false);
    setCurrent(null);
    setTimeline({ at: 0, total: 0 });
    releaseMedia();
    void drain();
  }

  function timeUpdate() {
    const player = element.current;
    if (!player || !objectUrl.current || !currentRef.current) return;
    setTimeline({ at: player.currentTime, total: Number.isFinite(player.duration) ? player.duration : 0 });
  }

  const upgrade = safeUpgrade(upgradeHref);
  const active = phase === "running" || phase === "paused";

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-5 text-white" aria-label={t.trip}>
      <header>
        <p className="text-sm font-semibold tracking-wider text-amber-300">Georgia Speaks</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{route.title[lang] || route.title.en}</h1>
        <p className="mt-2 text-sm text-slate-300">{t.driver}</p>
      </header>
      <div className="rounded-2xl border border-slate-600 bg-slate-950 p-5">
        <div className="mb-3 flex items-center justify-between gap-4">
          <span className="font-semibold">{t.route}</span>
          <span className="tabular-nums">{heardCount} / {ordered.length}</span>
        </div>
        <progress aria-label={t.route} className="h-3 w-full accent-amber-300" value={heardCount} max={Math.max(ordered.length, 1)} />
      </div>
      <div className="rounded-2xl border border-slate-600 bg-slate-950 p-5">
        <h2 className="text-2xl font-bold">{current ? current.title[lang] || current.title.en : t.waiting}</h2>
        <audio ref={element} preload="none" onEnded={finished} onDurationChange={timeUpdate} onTimeUpdate={timeUpdate} onError={() => {
          if (objectUrl.current && currentRef.current) setNotice(latest.current.t.audioError);
        }} />
        <div className="mt-4 flex items-center gap-3 tabular-nums">
          <span>{format(timeline.at)}</span>
          <progress aria-label={t.clip} className="h-3 flex-1 accent-amber-300" max={timeline.total || 1} value={timeline.at} />
          <span>{format(timeline.total)}</span>
        </div>
        {needsPlay && phase === "running" && <button type="button" className={primary + " mt-4"} onClick={playNow}>{t.play}</button>}
      </div>
      <div className="flex flex-wrap gap-3">
        {phase === "idle" && <button className={primary} type="button" onClick={() => void startSession(wasStarted)}>{wasStarted ? t.reset : t.start}</button>}
        {phase === "downloading" && <button className={secondary} type="button" onClick={endTour}>{t.cancel}</button>}
        {phase === "running" && <button className={primary} type="button" onClick={pauseTour}>{t.pause}</button>}
        {phase === "paused" && <button className={primary} type="button" onClick={resumeTour}>{t.resume}</button>}
        {active && <button className={secondary} type="button" onClick={endTour}>{t.stop}</button>}
        {enableSimulation && phase === "running" && <button className={secondary} type="button" onClick={simulateNext}>{t.next}</button>}
      </div>
      {phase === "downloading" && (
        <progress aria-label={t.loading} className="h-3 w-full accent-amber-300" value={progress.done} max={progress.total || 1} />
      )}
      <p role="status" aria-live="polite" className="text-slate-200">
        {notice || (phase === "downloading" ? `${t.loading}: ${progress.done}/${progress.total}` : phase === "running" ? t.ready : phase === "paused" ? t.paused : t.idle)}
      </p>
      {gate && (
        <dialog ref={dialog} onClose={() => setGate(null)} aria-labelledby="tour-upgrade-title" className="m-auto max-w-sm rounded-2xl border border-slate-500 bg-slate-950 p-6 text-white backdrop:bg-slate-950/75">
          <h2 id="tour-upgrade-title" className="text-xl font-bold">{t.locked}</h2>
          <p className="mt-2 text-slate-200">{gate.title[lang] || gate.title.en}</p>
          {!upgrade && <p className="mt-2 text-sm text-slate-300">{t.unavailable}</p>}
          <div className="mt-5 flex flex-wrap gap-3">
            {upgrade && <a className={primary + " inline-flex items-center"} href={upgrade}>{t.upgrade}</a>}
            <form method="dialog"><button type="submit" autoFocus className={secondary}>{t.close}</button></form>
          </div>
        </dialog>
      )}
    </section>
  );
}
