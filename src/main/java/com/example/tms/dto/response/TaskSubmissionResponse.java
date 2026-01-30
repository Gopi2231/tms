package com.example.tms.dto.response;

import com.example.tms.entity.SubmissionStatus;
import com.example.tms.entity.TaskSubmission;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TaskSubmissionResponse {

    private String id;
    private String taskId;
    private String taskTitle;
    private String userId;
    private String userName;
    private String fileUrl;
    private String content;
    private SubmissionStatus status;
    private Integer score;
    private String remarks;
    private String reviewedBy;
    private LocalDateTime submittedAt;
    private LocalDateTime reviewedAt;

    public static TaskSubmissionResponse fromEntity(TaskSubmission submission) {
        return TaskSubmissionResponse.builder()
                .id(submission.getId())
                .taskId(submission.getTask().getId())
                .taskTitle(submission.getTask().getTitle())
                .userId(submission.getUser().getId())
                .userName(submission.getUser().getFullName())
                .fileUrl(submission.getFileUrl())
                .content(submission.getContent())
                .status(submission.getStatus())
                .score(submission.getScore())
                .remarks(submission.getRemarks())
                .reviewedBy(submission.getReviewedBy() != null ? submission.getReviewedBy().getFullName() : null)
                .submittedAt(submission.getSubmittedAt())
                .reviewedAt(submission.getReviewedAt())
                .build();
    }
}
