package com.example.tms.dto.response;

import com.example.tms.entity.Training;
import com.example.tms.entity.TrainingStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TrainingResponse {

    private String id;
    private String title;
    private String description;
    private LocalDate startDate;
    private LocalDate endDate;
    private TrainingStatus status;
    private UserResponse trainer;
    private List<UserResponse> assignees;
    private List<TaskResponse> tasks;
    private Integer materialCount;
    private Integer taskCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static TrainingResponse fromEntity(Training training) {
        return TrainingResponse.builder()
                .id(training.getId())
                .title(training.getTitle())
                .description(training.getDescription())
                .startDate(training.getStartDate())
                .endDate(training.getEndDate())
                .status(training.getStatus())
                .trainer(training.getTrainer() != null ? UserResponse.fromEntity(training.getTrainer()) : null)
                .assignees(training.getAssignees() != null ? training.getAssignees().stream()
                        .map(UserResponse::fromEntity)
                        .toList() : null)
                .tasks(training.getTasks() != null ? training.getTasks().stream()
                        .map(TaskResponse::fromEntity)
                        .toList() : null)
                .materialCount(training.getMaterials() != null ? training.getMaterials().size() : 0)
                .taskCount(training.getTasks() != null ? training.getTasks().size() : 0)
                .createdAt(training.getCreatedAt())
                .updatedAt(training.getUpdatedAt())
                .build();
    }

    public static TrainingResponse fromEntityBasic(Training training) {
        return TrainingResponse.builder()
                .id(training.getId())
                .title(training.getTitle())
                .description(training.getDescription())
                .startDate(training.getStartDate())
                .endDate(training.getEndDate())
                .status(training.getStatus())
                .createdAt(training.getCreatedAt())
                .updatedAt(training.getUpdatedAt())
                .build();
    }
}
