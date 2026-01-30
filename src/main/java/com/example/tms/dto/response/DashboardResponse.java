package com.example.tms.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DashboardResponse {

    // Common
    private Long totalTrainings;
    private Long activeTrainings;
    private Long pendingTasks;
    private Long unreadNotifications;

    // Admin specific
    private Long totalUsers;
    private Long activeUsers;
    private Long pendingSubmissions;

    // User specific
    private Long assignedTrainings;
    private Long completedTrainings;
    private Double averageAttendance;
    private Long tasksSubmitted;
}
