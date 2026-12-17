import {
  createContext,
  useContext,
  type Dispatch,
  type SetStateAction,
} from "react";
import type {
  Session,
  Search,
  Translate,
  Mode,
  Visit,
  Booking,
} from "../lib/model";
export type Context = {
  t: Translate;
  ta: boolean;
  toggle: () => void;
  mode: (m: Mode) => string;
  date: (n: number, o?: Intl.DateTimeFormatOptions) => string;
  session?: Session;
  reload: () => Promise<void>;
  exit: (expired?: boolean) => void;
  auth: (join?: boolean) => void;
  search: Search;
  setSearch: Dispatch<SetStateAction<Search>>;
  visits: Visit[];
  now: number;
  refresh: () => void;
  loading?: boolean;
  visitError?: unknown;
  go: (route: string, replace?: boolean) => void;
  book: (b?: Booking) => void;
  notice: (text: string) => void;
  help: () => void;
};
export const AppContext = createContext<Context | null>(null);
export function useApp() {
  const value = useContext(AppContext);
  if (!value) throw Error("Missing provider");
  return value;
}
