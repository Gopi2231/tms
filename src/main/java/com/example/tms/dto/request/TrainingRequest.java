package com.example.tms.dto.request;

import com.example.tms.entity.TrainingStatus;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TrainingRequest {

    @NotBlank(message = "Title is required")
    private String title;

    private String description;

    @NotNull(message = "Start date is required")
    private LocalDate startDate;

    @NotNull(message = "End date is required")
    private LocalDate endDate;

    private String trainerId;

    private List<String> assigneeIds;

    private TrainingStatus status;

    @AssertTrue(message = "Start date must be before end date")
    public boolean isValidDateRange() {
        if (startDate == null || endDate == null) {
            return true; // @NotNull will handle null validation
        }
        return startDate.isBefore(endDate) || startDate.isEqual(endDate);
    }
}
