package com.example.tms.repository;

import com.example.tms.entity.Training;
import com.example.tms.entity.TrainingStatus;
import com.example.tms.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface TrainingRepository extends JpaRepository<Training, String> {

    List<Training> findByStatus(TrainingStatus status);

    List<Training> findByTrainer(User trainer);

    @Query("SELECT t FROM Training t JOIN t.assignees a WHERE a = :user")
    List<Training> findByAssignee(@Param("user") User user);

    @Query("SELECT t FROM Training t WHERE t.status = :status AND :user MEMBER OF t.assignees")
    List<Training> findByStatusAndAssignee(@Param("status") TrainingStatus status, @Param("user") User user);

    List<Training> findByStartDateBetween(LocalDate start, LocalDate end);

    @Query("SELECT COUNT(t) FROM Training t WHERE t.status = :status")
    long countByStatus(@Param("status") TrainingStatus status);

    @Query("SELECT t FROM Training t WHERE t.startDate <= :today AND t.endDate >= :today")
    List<Training> findActiveTrainings(@Param("today") LocalDate today);
}
