package com.example.tms.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * Performance entity for tracking user performance in trainings.
 */
@Entity
@Table(name = "performances", uniqueConstraints = {
        @UniqueConstraint(columnNames = { "user_id", "training_id" })
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Performance {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "training_id", nullable = false)
    private Training training;

    @Column
    @Builder.Default
    private Double attendancePercentage = 0.0;

    @Column
    @Builder.Default
    private Double taskCompletionRate = 0.0;

    @Column
    @Builder.Default
    private Integer overallScore = 0;

    @Column(columnDefinition = "TEXT")
    private String remarks;

    @Column
    private String grade;

    @UpdateTimestamp
    private LocalDateTime updatedAt;
}
