// Parked Plus extras that cost money to run. The server says which are on.

import { api } from './api';

export type PaidSwitches = { ai_day_planner: boolean; email_bookings: boolean; flight_alerts: boolean };
export type DayPlan = { stops: { idea_id: number; time: string; why: string }[]; summary: string };

export const getPaidSwitches = async () => (await api.get<PaidSwitches>('/paid-features/')).data;
export const planDay = async (trip: number, date: string) =>
  (await api.post<DayPlan>('/plan-day/', { trip, date })).data;
export const applyDayPlan = async (trip: number, date: string, stops: DayPlan['stops']) =>
  (await api.post('/plan-day/', { trip, date, apply: stops })).data;
export const getForwardingAddress = async () =>
  (await api.get<{ address: string }>('/forwarding-address/')).data.address;
