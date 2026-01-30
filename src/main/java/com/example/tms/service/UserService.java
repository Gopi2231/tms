package com.example.tms.service;

import com.example.tms.dto.response.*;
import com.example.tms.entity.*;
import com.example.tms.exception.CustomException;
import com.example.tms.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final TrainingRepository trainingRepository;
    private final TrainingMaterialRepository materialRepository;
    private final AttendanceRepository attendanceRepository;
    private final TaskRepository taskRepository;
    private final TaskSubmissionRepository submissionRepository;
    private final PerformanceRepository performanceRepository;
    private final NotificationRepository notificationRepository;

    public DashboardResponse getUserDashboard(String userId) {
        User user = getUser(userId);

        List<Training> assignedTrainings = trainingRepository.findByAssignee(user);
        long completedTrainings = assignedTrainings.stream()
                .filter(t -> t.getStatus() == TrainingStatus.COMPLETED)
                .count();

        // Calculate pending tasks (tasks from assigned trainings that user hasn't
        // submitted)
        List<Task> allTasks = taskRepository.findByTrainings(assignedTrainings);
        long pendingTasks = allTasks.stream()
                .filter(task -> !submissionRepository.existsByTaskAndUser(task, user))
                .count();

        long unreadNotifications = notificationRepository.countUnreadByUser(user);

        return DashboardResponse.builder()
                .assignedTrainings((long) assignedTrainings.size())
                .completedTrainings(completedTrainings)
                .pendingTasks(pendingTasks)
                .unreadNotifications(unreadNotifications)
                .build();
    }

    public List<TrainingResponse> getAssignedTrainings(String userId) {
        User user = getUser(userId);
        return trainingRepository.findByAssignee(user).stream()
                .map(TrainingResponse::fromEntityBasic)
                .toList();
    }

    public TrainingResponse getTrainingDetails(String userId, String trainingId) {
        User user = getUser(userId);
        Training training = trainingRepository.findById(trainingId)
                .orElseThrow(() -> new CustomException("Training not found", HttpStatus.NOT_FOUND));

        // Verify user is assigned to this training
        if (!training.getAssignees().contains(user)) {
            throw new CustomException("You are not assigned to this training", HttpStatus.FORBIDDEN);
        }

        return TrainingResponse.fromEntity(training);
    }

    public List<MaterialResponse> getTrainingMaterials(String userId, String trainingId) {
        User user = getUser(userId);
        Training training = trainingRepository.findById(trainingId)
                .orElseThrow(() -> new CustomException("Training not found", HttpStatus.NOT_FOUND));

        if (!training.getAssignees().contains(user)) {
            throw new CustomException("You are not assigned to this training", HttpStatus.FORBIDDEN);
        }

        return materialRepository.findByTraining(training).stream()
                .map(MaterialResponse::fromEntity)
                .toList();
    }

    @Transactional
    public AttendanceResponse markAttendance(String userId, String trainingId) {
        User user = getUser(userId);
        Training training = trainingRepository.findById(trainingId)
                .orElseThrow(() -> new CustomException("Training not found", HttpStatus.NOT_FOUND));

        if (!training.getAssignees().contains(user)) {
            throw new CustomException("You are not assigned to this training", HttpStatus.FORBIDDEN);
        }

        LocalDate today = LocalDate.now();

        // Check if training is active
        if (today.isBefore(training.getStartDate()) || today.isAfter(training.getEndDate())) {
            throw new CustomException("Training is not active today", HttpStatus.BAD_REQUEST);
        }

        // Check if already marked
        if (attendanceRepository.existsByUserAndTrainingAndDate(user, training, today)) {
            throw new CustomException("Attendance already marked for today", HttpStatus.CONFLICT);
        }

        Attendance attendance = Attendance.builder()
                .user(user)
                .training(training)
                .date(today)
                .status(AttendanceStatus.PRESENT)
                .build();

        attendance = attendanceRepository.save(attendance);
        log.info("Attendance marked for user {} in training {}", user.getEmail(), training.getTitle());

        // Notify Trainer
        if (training.getTrainer() != null && !training.getTrainer().getId().equals(user.getId())) {
            Notification notification = Notification.builder()
                    .user(training.getTrainer())
                    .title("New Attendance")
                    .message(user.getFullName() + " marked attendance for " + training.getTitle())
                    .training(training)
                    .isRead(false)
                    .build();
            notificationRepository.save(notification);
        }

        return AttendanceResponse.fromEntity(attendance);
    }

    public List<AttendanceResponse> getAttendanceHistory(String userId) {
        User user = getUser(userId);
        return attendanceRepository.findByUser(user).stream()
                .map(AttendanceResponse::fromEntity)
                .toList();
    }

    public List<TaskResponse> getAssignedTasks(String userId) {
        User user = getUser(userId);
        List<Training> trainings = trainingRepository.findByAssignee(user);
        return taskRepository.findByTrainings(trainings).stream()
                .map(TaskResponse::fromEntity)
                .toList();
    }

    @Transactional
    public TaskSubmissionResponse submitTask(String userId, String taskId, String fileUrl, String content) {
        User user = getUser(userId);
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new CustomException("Task not found", HttpStatus.NOT_FOUND));

        // Verify user is assigned to the training
        if (!task.getTraining().getAssignees().contains(user)) {
            throw new CustomException("You are not assigned to this training", HttpStatus.FORBIDDEN);
        }

        // Check if already submitted
        TaskSubmission existing = submissionRepository.findByTaskAndUser(task, user).orElse(null);

        if (existing != null) {
            // Update existing submission
            existing.setFileUrl(fileUrl);
            existing.setContent(content);
            existing.setStatus(SubmissionStatus.SUBMITTED);
            existing = submissionRepository.save(existing);
            log.info("Task submission updated for user {} on task {}", user.getEmail(), task.getTitle());
            return TaskSubmissionResponse.fromEntity(existing);
        }

        TaskSubmission submission = TaskSubmission.builder()
                .task(task)
                .user(user)
                .fileUrl(fileUrl)
                .content(content)
                .status(SubmissionStatus.SUBMITTED)
                .build();

        submission = submissionRepository.save(submission);
        log.info("Task submitted by user {} for task {}", user.getEmail(), task.getTitle());

        // Notify Trainer
        if (task.getTraining().getTrainer() != null && !task.getTraining().getTrainer().getId().equals(user.getId())) {
            Notification notification = Notification.builder()
                    .user(task.getTraining().getTrainer())
                    .title("New Task Submission")
                    .message(user.getFullName() + " submitted task: " + task.getTitle())
                    .training(task.getTraining())
                    .isRead(false)
                    .build();
            notificationRepository.save(notification);
        }

        return TaskSubmissionResponse.fromEntity(submission);
    }

    public List<TaskSubmissionResponse> getMySubmissions(String userId) {
        User user = getUser(userId);
        return submissionRepository.findByUser(user).stream()
                .map(TaskSubmissionResponse::fromEntity)
                .toList();
    }

    public List<PerformanceResponse> getPerformance(String userId) {
        User user = getUser(userId);
        return performanceRepository.findByUser(user).stream()
                .map(PerformanceResponse::fromEntity)
                .toList();
    }

    public List<NotificationResponse> getNotifications(String userId) {
        User user = getUser(userId);
        return notificationRepository.findTop10ByUserOrderByCreatedAtDesc(user).stream()
                .map(NotificationResponse::fromEntity)
                .toList();
    }

    @Transactional
    public void markNotificationAsRead(String userId, String notificationId) {
        User user = getUser(userId);
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new CustomException("Notification not found", HttpStatus.NOT_FOUND));

        if (!notification.getUser().getId().equals(user.getId())) {
            throw new CustomException("Not authorized", HttpStatus.FORBIDDEN);
        }

        notification.setIsRead(true);
        notificationRepository.save(notification);
    }

    @Transactional
    public void markAllNotificationsAsRead(String userId) {
        User user = getUser(userId);
        notificationRepository.markAllAsReadByUser(user);
    }

    public UserResponse getProfile(String userId) {
        User user = getUser(userId);
        return UserResponse.fromEntity(user);
    }

    private User getUser(String userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("User not found", HttpStatus.NOT_FOUND));
    }
}
