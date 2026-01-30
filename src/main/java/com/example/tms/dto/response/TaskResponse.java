package com.example.tms.dto.response;

import com.example.tms.entity.Task;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TaskResponse {

    private String id;
    private String trainingId;
    private String trainingTitle;
    private String title;
    private String description;
    private LocalDate deadline;
    private Integer maxScore;
    private String createdBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static TaskResponse fromEntity(Task task) {
        return TaskResponse.builder()
                .id(task.getId())
                .trainingId(task.getTraining().getId())
                .trainingTitle(task.getTraining().getTitle())
                .title(task.getTitle())
                .description(task.getDescription())
                .deadline(task.getDeadline())
                .maxScore(task.getMaxScore())
                .createdBy(task.getCreatedBy() != null ? task.getCreatedBy().getFullName() : null)
                .createdAt(task.getCreatedAt())
                .updatedAt(task.getUpdatedAt())
                .build();
    }
}
