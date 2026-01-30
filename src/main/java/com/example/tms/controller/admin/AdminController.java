package com.example.tms.controller.admin;

import com.example.tms.dto.request.*;
import com.example.tms.dto.response.*;
import com.example.tms.service.AdminService;
import com.example.tms.service.NotificationService;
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
@RequestMapping("/admin")
@RequiredArgsConstructor
@Tag(name = "Admin", description = "Admin endpoints for training management")
@SecurityRequirement(name = "bearerAuth")
public class AdminController {

    private final AdminService adminService;
    private final NotificationService notificationService;

    // ============ Dashboard ============

    @Operation(summary = "Get Admin Dashboard", description = "Get dashboard statistics for admin")
    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<DashboardResponse>> getDashboard() {
        DashboardResponse response = adminService.getAdminDashboard();
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    // ============ User Management ============

    @Operation(summary = "Get All Users", description = "Get list of all users")
    @GetMapping("/users")
    public ResponseEntity<ApiResponse<List<UserResponse>>> getAllUsers() {
        List<UserResponse> users = adminService.getAllUsers();
        return ResponseEntity.ok(ApiResponse.success(users));
    }

    @Operation(summary = "Get User by ID", description = "Get user details by ID")
    @GetMapping("/users/{userId}")
    public ResponseEntity<ApiResponse<UserResponse>> getUserById(@PathVariable String userId) {
        UserResponse user = adminService.getUserById(userId);
        return ResponseEntity.ok(ApiResponse.success(user));
    }

    @Operation(summary = "Create User", description = "Create a new user")
    @PostMapping("/users")
    public ResponseEntity<ApiResponse<UserResponse>> createUser(@Valid @RequestBody UserCreateRequest request) {
        UserResponse user = adminService.createUser(request);
        return ResponseEntity.ok(ApiResponse.success("User created successfully", user));
    }

    @Operation(summary = "Update User", description = "Update user details")
    @PutMapping("/users/{userId}")
    public ResponseEntity<ApiResponse<UserResponse>> updateUser(
            @PathVariable String userId,
            @RequestBody UserUpdateRequest request) {
        UserResponse user = adminService.updateUser(userId, request);
        return ResponseEntity.ok(ApiResponse.success("User updated successfully", user));
    }

    @Operation(summary = "Toggle User Status", description = "Activate or deactivate user")
    @PutMapping("/users/{userId}/toggle-status")
    public ResponseEntity<ApiResponse<Void>> toggleUserStatus(@PathVariable String userId) {
        adminService.toggleUserStatus(userId);
        return ResponseEntity.ok(ApiResponse.success("User status updated"));
    }

    @Operation(summary = "Reset User Password", description = "Reset password for a user")
    @PostMapping("/users/{userId}/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(
            @PathVariable String userId,
            @Valid @RequestBody PasswordResetRequest request) {
        request.setUserId(userId);
        adminService.resetPassword(request);
        return ResponseEntity.ok(ApiResponse.success("Password reset successfully"));
    }

    // ============ Training Management ============

    @Operation(summary = "Get All Trainings", description = "Get list of all trainings")
    @GetMapping("/trainings")
    public ResponseEntity<ApiResponse<List<TrainingResponse>>> getAllTrainings() {
        List<TrainingResponse> trainings = adminService.getAllTrainings();
        return ResponseEntity.ok(ApiResponse.success(trainings));
    }

    @Operation(summary = "Get Training by ID", description = "Get training details by ID")
    @GetMapping("/trainings/{trainingId}")
    public ResponseEntity<ApiResponse<TrainingResponse>> getTrainingById(@PathVariable String trainingId) {
        TrainingResponse training = adminService.getTrainingById(trainingId);
        return ResponseEntity.ok(ApiResponse.success(training));
    }

    @Operation(summary = "Create Training", description = "Create a new training")
    @PostMapping("/trainings")
    public ResponseEntity<ApiResponse<TrainingResponse>> createTraining(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody TrainingRequest request) {
        TrainingResponse training = adminService.createTraining(request, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Training created successfully", training));
    }

    @Operation(summary = "Update Training", description = "Update training details")
    @PutMapping("/trainings/{trainingId}")
    public ResponseEntity<ApiResponse<TrainingResponse>> updateTraining(
            @PathVariable String trainingId,
            @RequestBody TrainingRequest request) {
        TrainingResponse training = adminService.updateTraining(trainingId, request);
        return ResponseEntity.ok(ApiResponse.success("Training updated successfully", training));
    }

    @Operation(summary = "Assign Users to Training", description = "Assign users to a training")
    @PostMapping("/trainings/{trainingId}/assign")
    public ResponseEntity<ApiResponse<TrainingResponse>> assignUsers(
            @PathVariable String trainingId,
            @RequestBody List<String> userIds) {
        TrainingResponse training = adminService.assignUsersToTraining(trainingId, userIds);
        return ResponseEntity.ok(ApiResponse.success("Users assigned successfully", training));
    }

    @Operation(summary = "Remove User from Training", description = "Remove a user from a training")
    @DeleteMapping("/trainings/{trainingId}/users/{userId}")
    public ResponseEntity<ApiResponse<TrainingResponse>> removeUserFromTraining(
            @PathVariable String trainingId,
            @PathVariable String userId) {
        TrainingResponse training = adminService.removeUserFromTraining(trainingId, userId);
        return ResponseEntity.ok(ApiResponse.success("User removed successfully", training));
    }

    // ============ Training Materials ============

    @Operation(summary = "Get Training Materials", description = "Get all materials for a training")
    @GetMapping("/trainings/{trainingId}/materials")
    public ResponseEntity<ApiResponse<List<MaterialResponse>>> getTrainingMaterials(@PathVariable String trainingId) {
        List<MaterialResponse> materials = adminService.getTrainingMaterials(trainingId);
        return ResponseEntity.ok(ApiResponse.success(materials));
    }

    @Operation(summary = "Add Material", description = "Add material to a training")
    @PostMapping(value = "/trainings/{trainingId}/materials", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<MaterialResponse>> addMaterial(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String trainingId,
            @RequestParam("title") String title,
            @RequestParam("file") org.springframework.web.multipart.MultipartFile file,
            @RequestParam("fileType") String fileType,
            @RequestParam(value = "description", required = false) String description) {
        MaterialResponse material = adminService.addMaterial(trainingId, title, file, fileType, description,
                userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Material added successfully", material));
    }

    @Operation(summary = "Delete Material", description = "Delete a training material")
    @DeleteMapping("/materials/{materialId}")
    public ResponseEntity<ApiResponse<Void>> deleteMaterial(@PathVariable String materialId) {
        adminService.deleteMaterial(materialId);
        return ResponseEntity.ok(ApiResponse.success("Material deleted successfully"));
    }

    // ============ Attendance ============

    @Operation(summary = "Get Attendance by Training", description = "Get attendance records for a training")
    @GetMapping("/attendance/training/{trainingId}")
    public ResponseEntity<ApiResponse<List<AttendanceResponse>>> getAttendanceByTraining(
            @PathVariable String trainingId) {
        List<AttendanceResponse> attendance = adminService.getAttendanceByTraining(trainingId);
        return ResponseEntity.ok(ApiResponse.success(attendance));
    }

    @Operation(summary = "Get Attendance by User", description = "Get attendance records for a user")
    @GetMapping("/attendance/user/{userId}")
    public ResponseEntity<ApiResponse<List<AttendanceResponse>>> getAttendanceByUser(@PathVariable String userId) {
        List<AttendanceResponse> attendance = adminService.getAttendanceByUser(userId);
        return ResponseEntity.ok(ApiResponse.success(attendance));
    }

    @Operation(summary = "Update Attendance", description = "Correct/update an attendance record")
    @PutMapping("/attendance/{attendanceId}")
    public ResponseEntity<ApiResponse<AttendanceResponse>> updateAttendance(
            @PathVariable String attendanceId,
            @RequestBody AttendanceRequest request) {
        AttendanceResponse attendance = adminService.updateAttendance(attendanceId, request);
        return ResponseEntity.ok(ApiResponse.success("Attendance updated successfully", attendance));
    }

    // ============ Tasks ============

    @Operation(summary = "Get All Tasks", description = "Get list of all tasks")
    @GetMapping("/tasks/all")
    public ResponseEntity<ApiResponse<List<TaskResponse>>> getAllTasks() {
        List<TaskResponse> tasks = adminService.getAllTasks();
        return ResponseEntity.ok(ApiResponse.success(tasks));
    }

    @Operation(summary = "Get All Submissions", description = "Get list of all task submissions (all statuses)")
    @GetMapping("/submissions")
    public ResponseEntity<ApiResponse<List<TaskSubmissionResponse>>> getAllSubmissions() {
        List<TaskSubmissionResponse> submissions = adminService.getAllSubmissions();
        return ResponseEntity.ok(ApiResponse.success(submissions));
    }

    @Operation(summary = "Create Task", description = "Create a new task for a training")
    @PostMapping("/tasks")
    public ResponseEntity<ApiResponse<TaskResponse>> createTask(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody TaskRequest request) {
        TaskResponse task = adminService.createTask(request, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Task created successfully", task));
    }

    @Operation(summary = "Get Pending Submissions", description = "Get all pending task submissions")
    @GetMapping("/submissions/pending")
    public ResponseEntity<ApiResponse<List<TaskSubmissionResponse>>> getPendingSubmissions() {
        List<TaskSubmissionResponse> submissions = adminService.getPendingSubmissions();
        return ResponseEntity.ok(ApiResponse.success(submissions));
    }

    @Operation(summary = "Get Submissions by Training", description = "Get all submissions for a training")
    @GetMapping("/submissions/training/{trainingId}")
    public ResponseEntity<ApiResponse<List<TaskSubmissionResponse>>> getSubmissionsByTraining(
            @PathVariable String trainingId) {
        List<TaskSubmissionResponse> submissions = adminService.getSubmissionsByTraining(trainingId);
        return ResponseEntity.ok(ApiResponse.success(submissions));
    }

    @Operation(summary = "Review Submission", description = "Review a task submission")
    @PutMapping("/submissions/{submissionId}/review")
    public ResponseEntity<ApiResponse<TaskSubmissionResponse>> reviewSubmission(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String submissionId,
            @Valid @RequestBody SubmissionReviewRequest request) {
        TaskSubmissionResponse submission = adminService.reviewSubmission(
                submissionId, request, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Submission reviewed successfully", submission));
    }

    // ============ Performance ============

    @Operation(summary = "Update Performance", description = "Update user performance for a training")
    @PutMapping("/performance/{userId}/{trainingId}")
    public ResponseEntity<ApiResponse<PerformanceResponse>> updatePerformance(
            @PathVariable String userId,
            @PathVariable String trainingId,
            @Valid @RequestBody PerformanceRequest request) {
        PerformanceResponse performance = adminService.updatePerformance(userId, trainingId, request);
        return ResponseEntity.ok(ApiResponse.success("Performance updated successfully", performance));
    }

    // ============ Reports ============

    @Operation(summary = "Training Attendance Report", description = "Get attendance report for a training")
    @GetMapping("/reports/attendance/{trainingId}")
    public ResponseEntity<ApiResponse<List<AttendanceResponse>>> getTrainingAttendanceReport(
            @PathVariable String trainingId) {
        List<AttendanceResponse> report = adminService.getTrainingAttendanceReport(trainingId);
        return ResponseEntity.ok(ApiResponse.success(report));
    }

    @Operation(summary = "Training Performance Report", description = "Get performance report for a training")
    @GetMapping("/reports/performance/training/{trainingId}")
    public ResponseEntity<ApiResponse<List<PerformanceResponse>>> getTrainingPerformanceReport(
            @PathVariable String trainingId) {
        List<PerformanceResponse> report = adminService.getTrainingPerformanceReport(trainingId);
        return ResponseEntity.ok(ApiResponse.success(report));
    }

    @Operation(summary = "User Performance Report", description = "Get performance report for a user")
    @GetMapping("/reports/performance/user/{userId}")
    public ResponseEntity<ApiResponse<List<PerformanceResponse>>> getUserPerformanceReport(
            @PathVariable String userId) {
        List<PerformanceResponse> report = adminService.getUserPerformanceReport(userId);
        return ResponseEntity.ok(ApiResponse.success(report));
    }

    // ============ Notifications ============

    @Operation(summary = "Send Notification", description = "Send notification to users")
    @PostMapping("/notifications")
    public ResponseEntity<ApiResponse<Void>> sendNotification(@Valid @RequestBody NotificationRequest request) {
        notificationService.sendBulkNotification(request);
        return ResponseEntity.ok(ApiResponse.success("Notifications sent successfully"));
    }

    // ============ Profile ============

    @Operation(summary = "Get Admin Profile", description = "Get current admin's profile")
    @GetMapping("/profile")
    public ResponseEntity<ApiResponse<UserResponse>> getProfile(
            @AuthenticationPrincipal UserDetails userDetails) {
        UserResponse profile = adminService.getUserById(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(profile));
    }
}
