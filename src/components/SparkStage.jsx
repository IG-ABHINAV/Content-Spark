import {
  Component, lazy, Suspense, useCallback, useEffect, useId,
  useLayoutEffect, useRef, useState, useSyncExternalStore,
} from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, LayoutTemplate, Moon, MoveHorizontal, Pause, Play, RadioTower, Sun, Warehouse } from "lucide-react";
import RailwayFallback from "./RailwayFallback";
import { useTheme } from "../contexts/ThemeContext";
import "./spark-stage.css";

// Keep the train interactive even before the heavier renderer has arrived.
const RailwayScene = lazy(() => import("./RailwayScene"));
const stops = [
  { name: "Idea", route: "/suggestions" },
  { name: "Draft", route: "/generator" },
  { name: "Schedule", route: "/calendar" },
  { name: "Export", route: "/export" },
];
const branches = [
  { name: "Templates", route: "/templates", icon: LayoutTemplate },
  { name: "Depot", route: "/history", icon: Warehouse },
  { name: "Signal Tower", route: "/insights", icon: RadioTower },
];

const stations = [...stops, ...branches];

class SceneBoundary extends Component {
  state = { unavailable: false };
  static getDerivedStateFromError() { return { unavailable: true }; }
  render() { return this.state.unavailable ? this.props.fallback : this.props.children; }
}

const motionPreference = () => window.matchMedia("(prefers-reduced-motion: reduce)");
const readMotion = () => motionPreference().matches;
function watchMotion(listener) {
  const query = motionPreference();
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

function useTrain(reducedMotion) {
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const current = useRef(0);

  const moveTo = useCallback(position => {
    current.current = position;
    setProgress(position);
  }, []);

  useEffect(() => {
    if (!playing) return;
    if (reducedMotion) {
      setPlaying(false);
      return;
    }
    const started = performance.now();
    const startPosition = current.current;
    let frame;
    function advance(now) {
      const next = Math.min(1, startPosition + (now - started) / 10500);
      // The camera smooths between samples; avoid rerendering the SVG every frame.
      if (next === 1 || next - current.current >= 0.004) moveTo(next);
      if (next < 1) frame = requestAnimationFrame(advance);
      else setPlaying(false);
    }
    frame = requestAnimationFrame(advance);
    const pause = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener("visibilitychange", pause);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", pause);
    };
  }, [playing, reducedMotion, moveTo]);

  // Orbiting a room must not move the train or the branch signs underneath it.
  const pause = useCallback(() => setPlaying(false), []);

  function toggle() {
    if (progress === 1) moveTo(0);
    setPlaying(value => !value);
  }
  return { progress, playing, toggle, pause };
}

function RoomTools({ back, close, fromWalk, orbit, setOrbit, station }) {
  const { isDarkMode, toggleTheme } = useTheme();
  return (
    <>
      <div className="cs-rail__room-actions">
        <button className="cs-rail__back" type="button" onClick={close} ref={back}>
          <ArrowLeft size={18} aria-hidden="true" /> {fromWalk ? "Back to walk" : "Back to train"}
        </button>
        <button className="cs-rail__theme" type="button" onClick={toggleTheme}
          aria-label={isDarkMode ? "Use light controls" : "Use dark controls"}>
          {isDarkMode ? <Sun size={19} /> : <Moon size={19} />}
        </button>
      </div>
      <label className="cs-rail__orbit">
        <span><MoveHorizontal size={18} aria-hidden="true" /> Look around</span>
        <input type="range" aria-label={"Rotate " + station + " view"}
          min="-18" max="18" value={orbit}
          aria-valuetext={orbit === 0 ? "Facing forward" : Math.abs(orbit) + " degrees " + (orbit < 0 ? "left" : "right")}
          onChange={event => setOrbit(Number(event.target.value))} onDoubleClick={() => setOrbit(0)} />
      </label>
    </>
  );
}

export default function SparkStage({ routeTool }) {
  const navigate = useNavigate();
  const { pathname, state } = useLocation();
  const fromWalk = useRef(state?.fromWalk === true);
  const route = pathname.toLowerCase().replace(/\/+$/, "") || "/";
  const matched = stations.findIndex(stop => stop.route === route);
  const focusStop = matched < 0 ? null : matched;
  const inside = focusStop !== null;
  const panelId = useId();
  const reducedMotion = useSyncExternalStore(watchMotion, readMotion, () => true);
  const { progress, playing, toggle, pause } = useTrain(reducedMotion);
  const [readyStop, setReadyStop] = useState(focusStop);
  const [orbit, setOrbit] = useState(0);
  const scene = useRef(null);
  const back = useRef(null);
  const returnFocus = useRef(null);
  const controls = useRef([]);
  const activeStop = focusStop ?? Math.round(progress * (stops.length - 1));
  const revealed = inside && (reducedMotion || readyStop === focusStop);
  const station = stations[activeStop];

  const onSelectStop = useCallback(index => {
    if (!Number.isInteger(index) || !stations[index]) return;
    const trigger = document.activeElement;
    returnFocus.current = {
      index,
      trigger: scene.current?.contains(trigger) ? trigger : controls.current[index],
    };
    navigate(stations[index].route);
  }, [navigate]);
  const onSelectBranch = useCallback(index => {
    if (branches[index]) onSelectStop(stops.length + index);
  }, [onSelectStop]);
  const close = useCallback(() => navigate(fromWalk.current ? "/explore" : "/", { replace: true }), [navigate]);

  // The URL is the single source of truth: deep links and browser Back move
  // the same camera as the wagons, buildings and keyboard controls.
  useLayoutEffect(() => {
    setOrbit(0);
    if (inside) {
      pause();
      // Direct links, browser history and navigation within a tool may bypass
      // the scene click handler. Always remember the room actually entered.
      if (returnFocus.current?.index !== focusStop) {
        returnFocus.current = { index: focusStop, trigger: controls.current[focusStop] };
      }
      back.current?.focus({ preventScroll: true });
    } else if (returnFocus.current) {
      const { index, trigger } = returnFocus.current;
      // SVG signs unmount during close-up, and WebGL may replace the fallback.
      // In either case, the equivalent numbered control remains focusable.
      const dockTarget = controls.current[index];
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
      if (!trigger?.isConnected || document.activeElement !== trigger) {
        dockTarget?.focus({ preventScroll: true });
      }
      document.activeElement?.scrollIntoView?.({ block: "nearest", behavior: "instant" });
      returnFocus.current = null;
    }
  }, [inside, focusStop, pause]);

  useEffect(() => {
    if (!inside || reducedMotion) {
      setReadyStop(focusStop);
      return;
    }
    const delay = setTimeout(() => setReadyStop(focusStop), 780);
    return () => clearTimeout(delay);
  }, [focusStop, inside, reducedMotion]);

  function moveFocus(event, index) {
    const next = {
      ArrowRight: (index + 1) % stations.length,
      ArrowLeft: (index + stations.length - 1) % stations.length,
      Home: 0, End: stations.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    controls.current[next].focus();
  }

  const sceneProps = {
    progress, activeStop, focusStop, onSelectStop, onSelectBranch, reducedMotion, orbit: orbit / 18,
  };
  const fallback = <RailwayFallback {...sceneProps} />;

  return (
    <section className="cs-rail" data-interior={inside} aria-label="Content railway"
      onKeyDown={event => {
        if (event.key === "Escape" && inside && !event.defaultPrevented && !event.nativeEvent.isComposing) close();
      }}
    >
      <div className="cs-rail__viewport">
        <div className="cs-rail__scene" ref={scene} inert={inside}>
          <SceneBoundary fallback={fallback}>
            <Suspense fallback={fallback}>
              <RailwayScene {...sceneProps} />
            </Suspense>
          </SceneBoundary>
        </div>
        {inside && (
          <>
            <RoomTools fromWalk={fromWalk.current} back={back} close={close} orbit={orbit} setOrbit={setOrbit} station={station.name} />
            <div className="cs-rail__workspace" key={station.route} id={panelId} data-ready={revealed}
              role="region" tabIndex={0} aria-label={station.name + " workspace"} inert={!revealed}>
              {routeTool}
            </div>
          </>
        )}
      </div>

      <div className="cs-rail__dock">
        <div className="cs-rail__board">
          <div className="cs-rail__prompt">
            {!reducedMotion && !inside && (
              <button type="button" className="cs-rail__play" onClick={toggle} title={playing ? "Pause train" : "Play train ride"}
                aria-label={playing ? "Pause train" : progress === 1 ? "Replay train ride" : "Play train ride"}>
                {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
              </button>
            )}
          </div>
          <div className="cs-rail__stops" role="group" aria-label="Carriages">
            {stops.map(({ name }, index) => (
              <button type="button" key={name} ref={el => { controls.current[index] = el; }}
                data-active={activeStop === index} aria-current={activeStop === index ? "step" : undefined}
                aria-expanded={focusStop === index} aria-controls={focusStop === index ? panelId : undefined}
                onClick={() => focusStop === index ? close() : onSelectStop(index)}
                onKeyDown={event => moveFocus(event, index)}>
                <span aria-hidden="true" />{name}
              </button>
            ))}
          </div>
          <nav className="cs-rail__branches" aria-label="Branch lines">
            {branches.map((branch, index) => (
              <Link key={branch.route} to={branch.route} aria-current={route === branch.route ? "page" : undefined}
                ref={el => { controls.current[index + stops.length] = el; }}
                onKeyDown={event => moveFocus(event, index + stops.length)}>
                <branch.icon size={17} strokeWidth={1.8} aria-hidden="true" />{branch.name}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <span className="cs-rail__status" role="status">
        {inside ? (revealed ? station.name + " workspace open" : "Approaching " + station.name) :
          (playing ? "Train moving: " : "Train at ") + station.name}
      </span>
    </section>
  );
}
