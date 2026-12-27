import { createContext, useContext } from 'react';

/** The machine kept open by the layout, seen from any page of the application. */
export interface MachineRun {
  running: boolean;
  /** Takes the machine and its frame out of the page: what was done in it is lost. */
  close: () => void;
}

export const MachineRunContext = createContext<MachineRun>({ running: false, close: () => {} });

export const useMachineRun = () => useContext(MachineRunContext);
