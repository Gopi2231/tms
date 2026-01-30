package com.example.tms.service;

import com.example.tms.dto.request.*;
import com.example.tms.dto.response.*;
import com.example.tms.entity.*;
import com.example.tms.exception.CustomException;
import com.example.tms.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final TrainingRepository trainingRepository;
    private final TrainingMaterialRepository materialRepository;
    private final AttendanceRepository attendanceRepository;
    private final TaskRepository taskRepository;
    private final TaskSubmissionRepository submissionRepository;
    private final PerformanceRepository performanceRepository;
    private final PasswordEncoder passwordEncoder;
    private final NotificationService notificationService;
    private final FileStorageService fileStorageService;

    // ============ Dashboard ============

    public DashboardResponse getAdminDashboard() {
        long totalUsers = userRepository.count();
        long activeUsers = userRepository.findByActiveTrue().size();
        long totalTrainings = trainingRepository.count();
        long activeTrainings = trainingRepository.countByStatus(TrainingStatus.IN_PROGRESS);
        long pendingSubmissions = submissionRepository.countByStatus(SubmissionStatus.SUBMITTED);

        return DashboardResponse.builder()
                .totalUsers(totalUsers)
                .activeUsers(activeUsers)
                .totalTrainings(totalTrainings)
                .activeTrainings(activeTrainings)
                .pendingSubmissions(pendingSubmissions)
                .build();
    }

    // ============ User Management ============

    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .map(UserResponse::fromEntity)
                .toList();
    }

    public UserResponse getUserById(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("User not found", HttpStatus.NOT_FOUND));
        return UserResponse.fromEntity(user);
    }

    @Transactional
    public UserResponse createUser(UserCreateRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new CustomException("Email already exists", HttpStatus.CONFLICT);
        }

        User user = User.builder()
                .email(request.getEmail())
                .password(passwordEncoder.encode(
                        request.getPassword() != null && !request.getPassword().isEmpty() ? request.getPassword()
                                : "Welcome@123"))
                .fullName(request.getFullName())
                .role(request.getRole())
                .phone(request.getPhone())
                .department(request.getDepartment())
                .active(true)
                .build();

        user = userRepository.save(user);
        log.info("User created: {}", user.getEmail());

        return UserResponse.fromEntity(user);
    }

    @Transactional
    public UserResponse updateUser(String userId, UserUpdateRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("User not found", HttpStatus.NOT_FOUND));

        if (request.getFullName() != null) {
            user.setFullName(request.getFullName());
        }
        if (request.getPhone() != null) {
            user.setPhone(request.getPhone());
        }
        if (request.getDepartment() != null) {
            user.setDepartment(request.getDepartment());
        }
        if (request.getActive() != null) {
            user.setActive(request.getActive());
        }

        user = userRepository.save(user);
        log.info("User updated: {}", user.getEmail());

        return UserResponse.fromEntity(user);
    }

    @Transactional
    public void toggleUserStatus(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("User not found", HttpStatus.NOT_FOUND));

        user.setActive(!user.getActive());
        userRepository.save(user);
        log.info("User {} status changed to: {}", user.getEmail(), user.getActive());
    }

    @Transactional
    public void resetPassword(PasswordResetRequest request) {
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new CustomException("User not found", HttpStatus.NOT_FOUND));

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
        log.info("Password reset for user: {}", user.getEmail());
    }

    // ============ Training Management ============

    public List<TrainingResponse> getAllTrainings() {
        return trainingRepository.findAll().stream()
                .map(TrainingResponse::fromEntity)
                .toList();
    }

    public TrainingResponse getTrainingById(String trainingId) {
        Training training = trainingRepository.findById(trainingId)
                .orElseThrow(() -> new CustomException("Training not found", HttpStatus.NOT_FOUND));
        return TrainingResponse.fromEntity(training);
    }

    @Transactional
    public TrainingResponse createTraining(TrainingRequest request, String adminId) {
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new CustomException("Admin not found", HttpStatus.NOT_FOUND));

        User trainer = null;
        if (request.getTrainerId() != null) {
            trainer = userRepository.findById(request.getTrainerId())
                    .orElseThrow(() -> new CustomException("Trainer not found", HttpStatus.NOT_FOUND));
        }

        Training training = Training.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .trainer(trainer != null ? trainer : admin)
                .status(request.getStatus() != null ? request.getStatus() : TrainingStatus.DRAFT)
                .build();

        if (request.getAssigneeIds() != null && !request.getAssigneeIds().isEmpty()) {
            List<User> assignees = userRepository.findByIdIn(request.getAssigneeIds());
            training.setAssignees(new HashSet<>(assignees));
        }

        training = trainingRepository.save(training);
        log.info("Training created: {}", training.getTitle());

        // Notify assignees
        if (training.getAssignees() != null) {
            for (User assignee : training.getAssignees()) {
                notificationService.sendNotification(
                        assignee,
                        "Training Assigned",
                        "You have been assigned to: " + training.getTitle(),
                        training);
            }
        }

        return TrainingResponse.fromEntity(training);
    }

    @Transactional
    public TrainingResponse updateTraining(String trainingId, TrainingRequest request) {
        Training training = trainingRepository.findById(trainingId)
                .orElseThrow(() -> new CustomException("Training not found", HttpStatus.NOT_FOUND));

        if (request.getTitle() != null) {
            training.setTitle(request.getTitle());
        }
        if (request.getDescription() != null) {
            training.setDescription(request.getDescription());
        }
        if (request.getStartDate() != null) {
            training.setStartDate(request.getStartDate());
        }
        if (request.getEndDate() != null) {
            training.setEndDate(request.getEndDate());
        }
        if (request.getStatus() != null) {
            training.setStatus(request.getStatus());
        }
        if (request.getTrainerId() != null) {
            User trainer = userRepository.findById(request.getTrainerId())
                    .orElseThrow(() -> new CustomException("Trainer not found", HttpStatus.NOT_FOUND));
            training.setTrainer(trainer);
        }
        if (request.getAssigneeIds() != null) {
            List<User> assignees = userRepository.findByIdIn(request.getAssigneeIds());
            // Logic to find new assignees only?
            // Or just notify everyone? A bit spammy if already assigned.
            // Let's filter: verify who wasn't in the set before.
            Set<User> currentAssignees = training.getAssignees();
            for (User user : assignees) {
                if (!currentAssignees.contains(user)) {
                    notificationService.sendNotification(
                            user,
                            "Training Assigned",
                            "You have been assigned to: " + training.getTitle(),
                            training);
                }
            }
            training.setAssignees(new HashSet<>(assignees));
        }

        training = trainingRepository.save(training);
        log.info("Training updated: {}", training.getTitle());

        return TrainingResponse.fromEntity(training);
    }

    @Transactional
    public TrainingResponse assignUsersToTraining(String trainingId, List<String> userIds) {
        Training training = trainingRepository.findById(trainingId)
                .orElseThrow(() -> new CustomException("Training not found", HttpStatus.NOT_FOUND));

        List<User> users = userRepository.findByIdIn(userIds);
        training.getAssignees().addAll(users);
        training = trainingRepository.save(training);

        // Send notification to assigned users
        for (User user : users) {
            notificationService.sendNotification(
                    user,
                    "Training Assigned",
                    "You have been assigned to training: " + training.getTitle(),
                    training);
        }

        log.info("Users assigned to training: {}", training.getTitle());
        return TrainingResponse.fromEntity(training);
    }

    @Transactional
    public TrainingResponse removeUserFromTraining(String trainingId, String userId) {
        Training training = trainingRepository.findById(trainingId)
                .orElseThrow(() -> new CustomException("Training not found", HttpStatus.NOT_FOUND));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("User not found", HttpStatus.NOT_FOUND));

        training.getAssignees().remove(user);
        training = trainingRepository.save(training);

        log.info("User {} removed from training: {}", user.getFullName(), training.getTitle());
        return TrainingResponse.fromEntity(training);
    }

    // ============ Training Materials ============

    @Transactional
    public MaterialResponse addMaterial(String trainingId, String title,
            org.springframework.web.multipart.MultipartFile file,
            String fileType, String description, String adminId) {
        Training training = trainingRepository.findById(trainingId)
                .orElseThrow(() -> new CustomException("Training not found", HttpStatus.NOT_FOUND));

        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new CustomException("Admin not found", HttpStatus.NOT_FOUND));

        // Store file and get URL
        String fileUrl = fileStorageService.store(file);

        TrainingMaterial material = TrainingMaterial.builder()
                .training(training)
                .title(title)
                .description(description)
                .fileUrl(fileUrl)
                .fileType(fileType)
                .fileSize(file.getSize())
                .uploadedBy(admin)
                .build();

        material = materialRepository.save(material);
        log.info("Material added to training {}: {}", training.getTitle(), material.getTitle());

        return MaterialResponse.fromEntity(material);
    }

    public List<MaterialResponse> getTrainingMaterials(String trainingId) {
        Training training = trainingRepository.findById(trainingId)
                .orElseThrow(() -> new CustomException("Training not found", HttpStatus.NOT_FOUND));

        List<TrainingMaterial> materials = materialRepository.findByTraining(training);
        return materials.stream()
                .map(MaterialResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional
    public void deleteMaterial(String materialId) {
        TrainingMaterial material = materialRepository.findById(materialId)
                .orElseThrow(() -> new CustomException("Material not found", HttpStatus.NOT_FOUND));

        materialRepository.delete(material);
        log.info("Material deleted: {}", material.getTitle());
    }

    // ============ Attendance ============

    public List<AttendanceResponse> getAttendanceByTraining(String trainingId) {
        Training training = trainingRepository.findById(trainingId)
                .orElseThrow(() -> new CustomException("Training not found", HttpStatus.NOT_FOUND));

        return attendanceRepository.findByTraining(training).stream()
                .map(AttendanceResponse::fromEntity)
                .toList();
    }

    public List<AttendanceResponse> getAttendanceByUser(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("User not found", HttpStatus.NOT_FOUND));

        return attendanceRepository.findByUser(user).stream()
                .map(AttendanceResponse::fromEntity)
                .toList();
    }

    @Transactional
    public AttendanceResponse updateAttendance(String attendanceId, AttendanceRequest request) {
        Attendance attendance = attendanceRepository.findById(attendanceId)
                .orElseThrow(() -> new CustomException("Attendance not found", HttpStatus.NOT_FOUND));

        if (request.getStatus() != null) {
            attendance.setStatus(request.getStatus());
        }
        if (request.getRemarks() != null) {
            attendance.setRemarks(request.getRemarks());
        }

        attendance = attendanceRepository.save(attendance);
        log.info("Attendance updated for user {} on {}", attendance.getUser().getEmail(), attendance.getDate());

        return AttendanceResponse.fromEntity(attendance);
    }

    // ============ Tasks ============

    public List<TaskResponse> getAllTasks() {
        return taskRepository.findAll().stream()
                .map(TaskResponse::fromEntity)
                .toList();
    }

    public List<TaskSubmissionResponse> getAllSubmissions() {
        return submissionRepository.findAll().stream()
                .map(TaskSubmissionResponse::fromEntity)
                .toList();
    }

    @Transactional
    public TaskResponse createTask(TaskRequest request, String adminId) {
        Training training = trainingRepository.findById(request.getTrainingId())
                .orElseThrow(() -> new CustomException("Training not found", HttpStatus.NOT_FOUND));

        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new CustomException("Admin not found", HttpStatus.NOT_FOUND));

        Task task = Task.builder()
                .training(training)
                .title(request.getTitle())
                .description(request.getDescription())
                .deadline(request.getDeadline())
                .maxScore(request.getMaxScore())
                .createdBy(admin)
                .build();

        task = taskRepository.save(task);
        log.info("Task created: {}", task.getTitle());

        // Notify all assignees
        for (User assignee : training.getAssignees()) {
            notificationService.sendNotification(
                    assignee,
                    "New Task Assigned",
                    "A new task has been assigned: " + task.getTitle() + ". Deadline: " + task.getDeadline(),
                    training);
        }

        return TaskResponse.fromEntity(task);
    }

    public List<TaskSubmissionResponse> getPendingSubmissions() {
        return submissionRepository.findByStatus(SubmissionStatus.SUBMITTED).stream()
                .map(TaskSubmissionResponse::fromEntity)
                .toList();
    }

    public List<TaskSubmissionResponse> getSubmissionsByTraining(String trainingId) {
        return submissionRepository.findByTrainingId(trainingId).stream()
                .map(TaskSubmissionResponse::fromEntity)
                .toList();
    }

    @Transactional
    public TaskSubmissionResponse reviewSubmission(String submissionId, SubmissionReviewRequest request,
            String adminId) {
        TaskSubmission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new CustomException("Submission not found", HttpStatus.NOT_FOUND));

        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new CustomException("Admin not found", HttpStatus.NOT_FOUND));

        if (request.getStatus() != null) {
            submission.setStatus(request.getStatus());
        }
        if (request.getScore() != null) {
            submission.setScore(request.getScore());
        }
        if (request.getRemarks() != null) {
            submission.setRemarks(request.getRemarks());
        }

        submission.setReviewedBy(admin);
        submission.setReviewedAt(LocalDateTime.now());

        submission = submissionRepository.save(submission);
        log.info("Submission reviewed: {}", submission.getId());

        // Notify user
        notificationService.sendNotification(
                submission.getUser(),
                "Task Reviewed",
                "Your submission for '" + submission.getTask().getTitle() + "' has been reviewed.",
                submission.getTask().getTraining());

        return TaskSubmissionResponse.fromEntity(submission);
    }

    // ============ Performance ============

    @Transactional
    public PerformanceResponse updatePerformance(String userId, String trainingId, PerformanceRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("User not found", HttpStatus.NOT_FOUND));

        Training training = trainingRepository.findById(trainingId)
                .orElseThrow(() -> new CustomException("Training not found", HttpStatus.NOT_FOUND));

        Performance performance = performanceRepository.findByUserAndTraining(user, training)
                .orElse(Performance.builder()
                        .user(user)
                        .training(training)
                        .build());

        // Calculate attendance percentage
        long totalDays = training.getStartDate().datesUntil(training.getEndDate().plusDays(1)).count();
        long presentDays = attendanceRepository.countByUserAndTrainingAndStatus(user, training,
                AttendanceStatus.PRESENT);
        performance.setAttendancePercentage(totalDays > 0 ? (presentDays * 100.0 / totalDays) : 0.0);

        // Calculate task completion rate
        long totalTasks = taskRepository.countByTraining(training);
        long submittedTasks = submissionRepository.countByUserAndStatus(user, SubmissionStatus.SUBMITTED)
                + submissionRepository.countByUserAndStatus(user, SubmissionStatus.REVIEWED)
                + submissionRepository.countByUserAndStatus(user, SubmissionStatus.APPROVED);
        performance.setTaskCompletionRate(totalTasks > 0 ? (submittedTasks * 100.0 / totalTasks) : 0.0);

        if (request.getOverallScore() != null) {
            performance.setOverallScore(request.getOverallScore());
        }
        if (request.getRemarks() != null) {
            performance.setRemarks(request.getRemarks());
        }
        if (request.getGrade() != null) {
            performance.setGrade(request.getGrade());
        }

        performance = performanceRepository.save(performance);
        log.info("Performance updated for user {} in training {}", user.getEmail(), training.getTitle());

        return PerformanceResponse.fromEntity(performance);
    }

    // ============ Reports ============

    public List<AttendanceResponse> getTrainingAttendanceReport(String trainingId) {
        return getAttendanceByTraining(trainingId);
    }

    public List<PerformanceResponse> getTrainingPerformanceReport(String trainingId) {
        Training training = trainingRepository.findById(trainingId)
                .orElseThrow(() -> new CustomException("Training not found", HttpStatus.NOT_FOUND));

        return performanceRepository.findByTraining(training).stream()
                .map(PerformanceResponse::fromEntity)
                .toList();
    }

    public List<PerformanceResponse> getUserPerformanceReport(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("User not found", HttpStatus.NOT_FOUND));

        return performanceRepository.findByUser(user).stream()
                .map(PerformanceResponse::fromEntity)
                .toList();
    }
}
