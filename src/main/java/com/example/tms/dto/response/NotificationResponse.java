package com.example.tms.dto.response;

import com.example.tms.entity.Notification;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationResponse {

    private String id;
    private String title;
    private String message;
    private Boolean isRead;
    private String trainingId;
    private String trainingTitle;
    private String actionUrl;
    private LocalDateTime createdAt;

    public static NotificationResponse fromEntity(Notification notification) {
        return NotificationResponse.builder()
                .id(notification.getId())
                .title(notification.getTitle())
                .message(notification.getMessage())
                .isRead(notification.getIsRead())
                .trainingId(notification.getTraining() != null ? notification.getTraining().getId() : null)
                .trainingTitle(notification.getTraining() != null ? notification.getTraining().getTitle() : null)
                .actionUrl(notification.getActionUrl())
                .createdAt(notification.getCreatedAt())
                .build();
    }
}
