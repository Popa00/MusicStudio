import * as Tone from 'tone'
import { sustainedNotesAt } from '../music/chase'
import { pumpedBy } from '../music/pump'
import { eventsAtStep, type PlayTarget, type TriggerEvent } from '../music/schedule'
import { swingDelaySteps } from '../music/swing'
import { absoluteStepAtTicks, stepSeconds, stepsPerBar } from '../music/timing'
import type { Project } from '../project/types'
import type { AudioGraph } from './graph/graph'
import type { Metronome } from './metronome'
import { safely } from './safety'

/** Da dove il sequencer legge cosa suonare: dallo stato (dal vivo) o da un progetto fisso (export). */
export interface SequencerSource {
  project: () => Project
  target: () => PlayTarget
  metronome: () => boolean
  onStep?: (step: number, time: number) => void
}

/**
 * Ogni sedicesimo calcola gli eventi di quello step e li fa suonare agli strumenti delle tracce.
 * Restituisce una funzione che rimuove la programmazione.
 */
export function scheduleSequencer(graph: AudioGraph, source: SequencerSource, metronome: Metronome | null): () => void {
  const transport = Tone.getTransport()
  // Il trasporto emette "start" al Play e a ogni salto, "loop" quando ricomincia il giro:
  // il primo step dopo recupera le note iniziate prima e ancora in corso.
  let resumed = true
  const markResumed = () => {
    resumed = true
  }
  transport.on('start', markResumed)
  transport.on('loop', markResumed)

  function playStep(time: number): void {
    const project = source.project()
    const step = absoluteStepAtTicks(transport.getTicksAtTime(time), transport.PPQ)
    const seconds = stepSeconds(project.bpm)
    // Lo swing ritarda le note "in mezzo" (contate dall'inizio della battuta, così anche in 5/8 o 7/8
    // il primo battito resta al suo posto); metronomo e grafica restano sul tempo regolare.
    const swingDelay = swingDelaySteps(step % stepsPerBar(project.timeSignature), project.swing) * seconds
    // Ogni traccia segue lo swing quanto indicato nel suo mixer (0 = resta dritta).
    const follow = (trackId: string) => project.tracks.find((t) => t.id === trackId)?.mixer.swing ?? 1
    const timed: { event: TriggerEvent; at: number }[] = eventsAtStep(project, source.target(), step).map((event) => ({
      event,
      at: time + swingDelay * follow(event.trackId),
    }))
    // La "pompa" scatta con i colpi di cassa di questo step (non con le note recuperate qui sotto).
    for (const { event, at } of timed) {
      for (const { trackId, pump } of pumpedBy(project, event)) safely(() => graph.track(trackId)?.pump.trigger(at, pump))
    }
    if (resumed) {
      resumed = false
      // Le note già iniziate prima ripartono subito, senza swing.
      safely(() => timed.push(...sustainedNotesAt(project, source.target(), step).map((event) => ({ event, at: time }))), 'note in corso')
    }
    // Un errore di un singolo strumento non deve mai fermare il resto della riproduzione.
    for (const { event, at } of timed) {
      safely(() => graph.track(event.trackId)?.instrument.play(event, at, seconds))
    }
    if (metronome && source.metronome()) safely(() => metronome.tick(step, project.timeSignature, time))
    safely(() => source.onStep?.(step, time))
  }

  const id = transport.scheduleRepeat((time) => safely(() => playStep(time), 'passo del sequencer'), '16n', 0)

  return () => {
    transport.clear(id)
    transport.off('start', markResumed)
    transport.off('loop', markResumed)
  }
}
