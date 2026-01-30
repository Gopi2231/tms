package com.example.tms.dto.response;

import com.example.tms.entity.TrainingMaterial;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MaterialResponse {

    private String id;
    private String title;
    private String description;
    private String fileUrl;
    private String fileType;
    private Long fileSize;
    private String uploadedBy;
    private LocalDateTime createdAt;

    public static MaterialResponse fromEntity(TrainingMaterial material) {
        return MaterialResponse.builder()
                .id(material.getId())
                .title(material.getTitle())
                .description(material.getDescription())
                .fileUrl(material.getFileUrl())
                .fileType(material.getFileType())
                .fileSize(material.getFileSize())
                .uploadedBy(material.getUploadedBy() != null ? material.getUploadedBy().getFullName() : null)
                .createdAt(material.getCreatedAt())
                .build();
    }
}
