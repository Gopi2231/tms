package com.example.tms.service;

import com.example.tms.dto.request.NotificationRequest;
import com.example.tms.entity.Notification;
import com.example.tms.entity.Training;
import com.example.tms.entity.User;
import com.example.tms.exception.CustomException;
import com.example.tms.repository.NotificationRepository;
import com.example.tms.repository.TrainingRepository;
import com.example.tms.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final TrainingRepository trainingRepository;

    @Transactional
    public void sendNotification(User user, String title, String message, Training training) {
        Notification notification = Notification.builder()
                .user(user)
                .title(title)
                .message(message)
                .training(training)
                .isRead(false)
                .build();

        notificationRepository.save(notification);
        log.info("Notification sent to {}: {}", user.getEmail(), title);
    }

    @Transactional
    public void sendNotification(User user, String title, String message, String actionUrl) {
        Notification notification = Notification.builder()
                .user(user)
                .title(title)
                .message(message)
                .actionUrl(actionUrl)
                .isRead(false)
                .build();

        notificationRepository.save(notification);
        log.info("Notification sent to {}: {}", user.getEmail(), title);
    }

    @Transactional
    public List<Notification> sendBulkNotification(NotificationRequest request) {
        List<Notification> notifications = new ArrayList<>();

        List<User> targetUsers;

        if (request.getUserIds() != null && !request.getUserIds().isEmpty()) {
            // Send to specific users
            targetUsers = userRepository.findByIdIn(request.getUserIds());
        } else if (request.getTrainingId() != null) {
            // Send to all users in a training
            Training training = trainingRepository.findById(request.getTrainingId())
                    .orElseThrow(() -> new CustomException("Training not found", HttpStatus.NOT_FOUND));
            targetUsers = new ArrayList<>(training.getAssignees());
        } else {
            // Send to all active users
            targetUsers = userRepository.findByActiveTrue();
        }

        Training training = null;
        if (request.getTrainingId() != null) {
            training = trainingRepository.findById(request.getTrainingId()).orElse(null);
        }

        for (User user : targetUsers) {
            Notification notification = Notification.builder()
                    .user(user)
                    .title(request.getTitle())
                    .message(request.getMessage())
                    .training(training)
                    .actionUrl(request.getActionUrl())
                    .isRead(false)
                    .build();

            notifications.add(notificationRepository.save(notification));
        }

        log.info("Bulk notification sent to {} users: {}", targetUsers.size(), request.getTitle());
        return notifications;
    }
}
