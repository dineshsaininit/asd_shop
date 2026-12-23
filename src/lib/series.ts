import 'server-only'
import { q } from './db'
/** Money or counts per day (IST) for the last 30 days, including empty days. */
export const daily = (sum: string, from: string, date: string, where: string, args: unknown[] = []) => q(`select to_char(d,'YYYY-MM-DD') "day", coalesce(x.v,0) v from generate_series((now() at time zone 'Asia/Kolkata')::date-29,(now() at time zone 'Asia/Kolkata')::date,'1 day') d
  left join (select (${date} at time zone 'Asia/Kolkata')::date k, ${sum} v from ${from} where ${where} and ${date} > now()-interval '31 days' group by 1) x on x.k=d::date order by d`, args) as Promise<{ day: string; v: number }[]>
