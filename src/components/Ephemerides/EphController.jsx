import { useEffect, useState, useRef } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import { usePlotStore, useSettingsStore, useStore } from "../../store";
import { useEphemeridesStore } from "./ephemeridesStore";
import { withinEphemerisEnd } from "./ephemerisBounds";
import {
  posToDate,
  posToTime,
  dateTimeToPos,
  addYears,
  addMonths,
  sYear,
  sMonth,
} from "../../utils/time-date-functions";
import {
  getPlotSunMarsBinaryDiagnostics,
  movePlotModel,
  getPlotModelRaDecDistance,
} from "../../utils/plotModelFunctions";
import { createSunMarsBinaryDiagnostics } from "../../utils/sunMarsBinaryState";
import { sunMarsBinaryDiagnosticsToRow } from "../../utils/sunMarsBinaryCsv";
import {
  getLunarFrameDiagnosticRow, getModelEquatorialQuaternion,
  MODEL_FRAME_REFERENCE_DATE, MODEL_FRAME_REFERENCE_TIME,
} from "../../utils/lunarFrameDiagnostics";

const EphController = () => {
  const { scene, invalidate } = useThree(); // invalidate is grabbed here
  const plotObjects = usePlotStore((s) => s.plotObjects);

  const {
    trigger,
    params,
    resetTrigger,
    setGeneratedData,
    setGenerationError,
    setIsGenerating,
    setProgress,
  } = useEphemeridesStore();

  const [generating, setGenerating] = useState(false);
  const binaryDiagnosticsRef = useRef(createSunMarsBinaryDiagnostics());

  const jobRef = useRef({
    startPos: 0,
    currentStep: 0,
    totalSteps: 0,
    increment: 0,
    checkedPlanets: [],
    data: {},
    binaryDiagnostics: false,
    observerConfig: null,
    binaryRows: [],
    lunarFrameRows: [],
    lastProgress: 0,
  });

  // 1. Initialize Job
  useEffect(() => {
    if (trigger && params) {
      setIsGenerating(true);
      setProgress(0);

      const startPos = dateTimeToPos(params.startDate, "00:00:00");
      const endPos = dateTimeToPos(params.endDate, "00:00:00");
      let increment = params.stepSize * params.stepFactor;

      // Reverse direction if Start > End
      if (startPos > endPos) {
        increment = -increment;
      }

      const totalSteps = Math.round((endPos - startPos) / increment);

      // Initialize Data Structure
      const initialData = {};
      params.checkedPlanets.forEach((planet) => {
        initialData[planet] = [];
      });

      // Setup Job
      jobRef.current = {
        startDate: params.startDate,
        stepSize: params.stepSize,
        stepFactor: params.stepFactor,
        startPos: startPos,
        endPos: endPos,
        currentStep: 0,
        totalSteps: totalSteps,
        increment: increment,
        checkedPlanets: params.checkedPlanets,
        data: initialData,
        binaryDiagnostics: params.binaryDiagnostics === true,
        lunarFrameDiagnostics: params.lunarFrameDiagnostics === true,
        settingsSnapshot: params.lunarFrameDiagnostics ? JSON.stringify(useSettingsStore.getState().settings) : null,
        lunarReferenceQuaternion: null,
        observerConfig: params.observerConfig || null,
        binaryRows: [],
        lunarFrameRows: [],
        lastProgress: 0,
      };

      setGenerating(true);
      resetTrigger();
    }
  }, [
    trigger,
    params,
    resetTrigger,
    setGenerationError,
    setIsGenerating,
    setProgress,
  ]);

  // 2. Process Job in Chunks
  useFrame(() => {
    // Check for Cancellation
    if (generating && !useEphemeridesStore.getState().isGenerating) {
      setGenerating(false);
      return;
    }

    if (!generating) return;

    // Keep the loop alive while generating
    invalidate();

    const job = jobRef.current;
    if (job.lunarFrameDiagnostics && (!useStore.getState().actualPlanetSizes || JSON.stringify(useSettingsStore.getState().settings) !== job.settingsSnapshot)) {
      setGenerationError("Frame-vector export stopped because planet-size mode or model settings changed during generation. Restore Actual planet sizes and generate again.");
      setGenerating(false);
      return;
    }
    const BATCH_SIZE = 50;
    let batchCount = 0;

    while (job.currentStep <= job.totalSteps && batchCount < BATCH_SIZE) {
      let currentPos, currentDate, currentTime;

      // Pin to the original exact start time (e.g., "00:00:00")
      const startTime = posToTime(job.startPos);

      // Calendar-aware stepping to prevent time-of-day drift
      if (job.stepFactor === sYear) {
        const dir = job.increment < 0 ? -1 : 1;
        currentDate = addYears(
          job.startDate,
          job.stepSize * job.currentStep * dir
        );
        currentTime = startTime;
        currentPos = dateTimeToPos(currentDate, currentTime);
      } else if (job.stepFactor === sMonth) {
        const dir = job.increment < 0 ? -1 : 1;
        currentDate = addMonths(
          job.startDate,
          job.stepSize * job.currentStep * dir
        );
        currentTime = startTime;
        currentPos = dateTimeToPos(currentDate, currentTime);
      } else {
        // Fallback for days, hours, minutes
        currentPos = job.startPos + job.currentStep * job.increment;
        currentDate = posToDate(currentPos);
        currentTime = posToTime(currentPos);
      }

      if (!withinEphemerisEnd(currentPos, job.endPos, job.increment)) {
        job.currentStep = job.totalSteps + 1;
        break;
      }

      if (job.lunarFrameDiagnostics && !job.lunarReferenceQuaternion) {
        movePlotModel(plotObjects, dateTimeToPos(MODEL_FRAME_REFERENCE_DATE, MODEL_FRAME_REFERENCE_TIME));
        job.lunarReferenceQuaternion = getModelEquatorialQuaternion(plotObjects);
        if (!job.lunarReferenceQuaternion) {
          setGenerationError("Frame-vector export could not find the Earth's equatorial frame at the reference epoch.");
          setGenerating(false);
          return;
        }
      }
      movePlotModel(plotObjects, currentPos);

      if (job.lunarFrameDiagnostics) {
        const row = getLunarFrameDiagnosticRow(plotObjects, currentDate, currentTime, currentPos, job.lunarReferenceQuaternion);
        if (!row) {
          setGenerationError("Frame-vector export could not find the SystemCenter, Earth, Sun, Moon and Earth-equatorial frame. No partial CSV was saved.");
          setGenerating(false);
          return;
        }
        job.lunarFrameRows.push(row);
      }

      if (job.binaryDiagnostics) {
        const diagnostics = getPlotSunMarsBinaryDiagnostics(
          plotObjects,
          binaryDiagnosticsRef.current
        );
        const row = sunMarsBinaryDiagnosticsToRow(
          currentDate,
          currentTime,
          diagnostics
        );
        if (row) job.binaryRows.push(row);
      }

      job.checkedPlanets.forEach((name) => {
        const data = getPlotModelRaDecDistance(name, plotObjects, {
          ...job.observerConfig,
          time: currentPos,
        }, 3);
        if (data) {
          job.data[name].push({
            date: currentDate,
            time: currentTime,
            ra: data.ra,
            dec: data.dec,
            dist: data.dist,
            elong: data.elongation,
          });
        }
      });

      job.currentStep++;
      batchCount++;
    }

    const progress = Math.min(
      100,
      Math.floor((job.currentStep / (job.totalSteps + 1)) * 100)
    );

    if (progress > job.lastProgress) {
      setProgress(progress);
      job.lastProgress = progress;
    }

    // Completion Check
    if (job.currentStep > job.totalSteps) {
      if (job.binaryDiagnostics && job.binaryRows.length === 0) {
        setGenerationError(
          "Sun-Mars binary diagnostics could not find the SystemCenter, Earth, Sun and Mars pivots."
        );
      } else {
        setGeneratedData(job.data, job.binaryRows, job.lunarFrameRows);
      }
      setGenerating(false);
      setProgress(100);
    }
  });

  return null;
};
export default EphController;
