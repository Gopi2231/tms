package com.example.tms.dto.request;

import com.example.tms.entity.SubmissionStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SubmissionReviewRequest {

    private SubmissionStatus status;

    @Min(0)
    @Max(100)
    private Integer score;

    private String remarks;
}
