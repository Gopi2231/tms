package com.example.tms.dto.response;

import com.example.tms.entity.Attendance;
import com.example.tms.entity.AttendanceStatus;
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
public class AttendanceResponse {

    private String id;
    private String userId;
    private String userName;
    private String trainingId;
    private String trainingTitle;
    private LocalDate date;
    private AttendanceStatus status;
    private String remarks;
    private LocalDateTime markedAt;

    public static AttendanceResponse fromEntity(Attendance attendance) {
        return AttendanceResponse.builder()
                .id(attendance.getId())
                .userId(attendance.getUser().getId())
                .userName(attendance.getUser().getFullName())
                .trainingId(attendance.getTraining().getId())
                .trainingTitle(attendance.getTraining().getTitle())
                .date(attendance.getDate())
                .status(attendance.getStatus())
                .remarks(attendance.getRemarks())
                .markedAt(attendance.getMarkedAt())
                .build();
    }
}
