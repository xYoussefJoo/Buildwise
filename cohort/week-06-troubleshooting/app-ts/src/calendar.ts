/**
 * The clinic chain's shared calendar service (an external HTTP API).
 * Every booking is mirrored there so doctors see it on their phones.
 * Typical latency: 30–80 ms.
 */
export interface Calendar {
  reserve(doctorId: number, startsAt: string): Promise<void>;
}

export const sharedCalendar: Calendar = {
  async reserve() {
    await new Promise((resolve) => setTimeout(resolve, 30 + Math.random() * 50));
  },
};
