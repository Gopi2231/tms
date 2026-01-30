package com.example.tms.controller.user;

import com.example.tms.dto.request.TaskSubmissionRequest;
import com.example.tms.dto.response.*;
import com.example.tms.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/user")
@RequiredArgsConstructor
@Tag(name = "User", description = "User (Trainee) endpoints")
@SecurityRequirement(name = "bearerAuth")
public class UserController {

    private final UserService userService;

    // ============ Dashboard ============

    @Operation(summary = "Get Dashboard", description = "Get user dashboard with summary stats")
    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<DashboardResponse>> getDashboard(
            @AuthenticationPrincipal UserDetails userDetails) {
        DashboardResponse response = userService.getUserDashboard(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    // ============ Trainings ============

    @Operation(summary = "Get Assigned Trainings", description = "Get list of trainings assigned to user")
    @GetMapping("/trainings")
    public ResponseEntity<ApiResponse<List<TrainingResponse>>> getAssignedTrainings(
            @AuthenticationPrincipal UserDetails userDetails) {
        List<TrainingResponse> trainings = userService.getAssignedTrainings(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(trainings));
    }

    @Operation(summary = "Get Training Details", description = "Get detailed information about a training")
    @GetMapping("/trainings/{trainingId}")
    public ResponseEntity<ApiResponse<TrainingResponse>> getTrainingDetails(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String trainingId) {
        TrainingResponse training = userService.getTrainingDetails(userDetails.getUsername(), trainingId);
        return ResponseEntity.ok(ApiResponse.success(training));
    }

    // ============ Materials ============

    @Operation(summary = "Get Training Materials", description = "Get materials for a specific training")
    @GetMapping("/trainings/{trainingId}/materials")
    public ResponseEntity<ApiResponse<List<MaterialResponse>>> getTrainingMaterials(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String trainingId) {
        List<MaterialResponse> materials = userService.getTrainingMaterials(userDetails.getUsername(), trainingId);
        return ResponseEntity.ok(ApiResponse.success(materials));
    }

    // ============ Attendance ============

    @Operation(summary = "Mark Attendance", description = "Mark attendance for today in a training")
    @PostMapping("/attendance/{trainingId}")
    public ResponseEntity<ApiResponse<AttendanceResponse>> markAttendance(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String trainingId) {
        AttendanceResponse attendance = userService.markAttendance(userDetails.getUsername(), trainingId);
        return ResponseEntity.ok(ApiResponse.success("Attendance marked successfully", attendance));
    }

    @Operation(summary = "Get Attendance History", description = "Get user's attendance history")
    @GetMapping("/attendance")
    public ResponseEntity<ApiResponse<List<AttendanceResponse>>> getAttendanceHistory(
            @AuthenticationPrincipal UserDetails userDetails) {
        List<AttendanceResponse> history = userService.getAttendanceHistory(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(history));
    }

    // ============ Tasks ============

    @Operation(summary = "Get Assigned Tasks", description = "Get all tasks from assigned trainings")
    @GetMapping("/tasks")
    public ResponseEntity<ApiResponse<List<TaskResponse>>> getAssignedTasks(
            @AuthenticationPrincipal UserDetails userDetails) {
        List<TaskResponse> tasks = userService.getAssignedTasks(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(tasks));
    }

    @Operation(summary = "Submit Task", description = "Submit a task with file or content")
    @PostMapping("/tasks/{taskId}/submit")
    public ResponseEntity<ApiResponse<TaskSubmissionResponse>> submitTask(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String taskId,
            @Valid @RequestBody TaskSubmissionRequest request) {
        TaskSubmissionResponse submission = userService.submitTask(
                userDetails.getUsername(), taskId, request.getFileUrl(), request.getContent());
        return ResponseEntity.ok(ApiResponse.success("Task submitted successfully", submission));
    }

    @Operation(summary = "Get My Submissions", description = "Get all task submissions by current user")
    @GetMapping("/submissions")
    public ResponseEntity<ApiResponse<List<TaskSubmissionResponse>>> getMySubmissions(
            @AuthenticationPrincipal UserDetails userDetails) {
        List<TaskSubmissionResponse> submissions = userService.getMySubmissions(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(submissions));
    }

    // ============ Performance ============

    @Operation(summary = "Get Performance", description = "Get user's performance summary")
    @GetMapping("/performance")
    public ResponseEntity<ApiResponse<List<PerformanceResponse>>> getPerformance(
            @AuthenticationPrincipal UserDetails userDetails) {
        List<PerformanceResponse> performance = userService.getPerformance(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(performance));
    }

    // ============ Notifications ============

    @Operation(summary = "Get Notifications", description = "Get all notifications")
    @GetMapping("/notifications")
    public ResponseEntity<ApiResponse<List<NotificationResponse>>> getNotifications(
            @AuthenticationPrincipal UserDetails userDetails) {
        List<NotificationResponse> notifications = userService.getNotifications(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(notifications));
    }

    @Operation(summary = "Mark Notification as Read", description = "Mark a notification as read")
    @PutMapping("/notifications/{notificationId}/read")
    public ResponseEntity<ApiResponse<Void>> markNotificationAsRead(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String notificationId) {
        userService.markNotificationAsRead(userDetails.getUsername(), notificationId);
        return ResponseEntity.ok(ApiResponse.success("Notification marked as read"));
    }

    @Operation(summary = "Mark All Notifications as Read", description = "Mark all notifications as read")
    @PutMapping("/notifications/read-all")
    public ResponseEntity<ApiResponse<Void>> markAllNotificationsAsRead(
            @AuthenticationPrincipal UserDetails userDetails) {
        userService.markAllNotificationsAsRead(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success("All notifications marked as read"));
    }

    // ============ Profile ============

    @Operation(summary = "Get Profile", description = "Get current user's profile")
    @GetMapping("/profile")
    public ResponseEntity<ApiResponse<UserResponse>> getProfile(
            @AuthenticationPrincipal UserDetails userDetails) {
        UserResponse profile = userService.getProfile(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(profile));
    }
}
