package hu.unideb.szfm.csoneked.dto;

import lombok.*;

/**
 * Admin felület 4 fő mérőszáma
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdminMetricsDto {
    private long totalEvents;
    private long activeBookings;
    private long totalRevenueHancoin;
    private int occupancyRatePercent;

    public long getTotalEvents() { return totalEvents; }
    public void setTotalEvents(long totalEvents) { this.totalEvents = totalEvents; }

    public long getActiveBookings() { return activeBookings; }
    public void setActiveBookings(long activeBookings) { this.activeBookings = activeBookings; }

    public long getTotalRevenueHancoin() { return totalRevenueHancoin; }
    public void setTotalRevenueHancoin(long totalRevenueHancoin) { this.totalRevenueHancoin = totalRevenueHancoin; }

    public int getOccupancyRatePercent() { return occupancyRatePercent; }
    public void setOccupancyRatePercent(int occupancyRatePercent) { this.occupancyRatePercent = occupancyRatePercent; }
}
