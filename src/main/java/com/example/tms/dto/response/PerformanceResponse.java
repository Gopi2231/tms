package com.example.tms.dto.response;

import com.example.tms.entity.Performance;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PerformanceResponse {

    private String id;
    private String userId;
    private String userName;
    private String trainingId;
    private String trainingTitle;
    private Double attendancePercentage;
    private Double taskCompletionRate;
    private Integer overallScore;
    private String remarks;
    private String grade;
    private LocalDateTime updatedAt;

    public static PerformanceResponse fromEntity(Performance performance) {
        return PerformanceResponse.builder()
                .id(performance.getId())
                .userId(performance.getUser().getId())
                .userName(performance.getUser().getFullName())
                .trainingId(performance.getTraining().getId())
                .trainingTitle(performance.getTraining().getTitle())
                .attendancePercentage(performance.getAttendancePercentage())
                .taskCompletionRate(performance.getTaskCompletionRate())
                .overallScore(performance.getOverallScore())
                .remarks(performance.getRemarks())
                .grade(performance.getGrade())
                .updatedAt(performance.getUpdatedAt())
                .build();
    }
}
