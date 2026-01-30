package com.example.tms.repository;

import com.example.tms.entity.SubmissionStatus;
import com.example.tms.entity.Task;
import com.example.tms.entity.TaskSubmission;
import com.example.tms.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TaskSubmissionRepository extends JpaRepository<TaskSubmission, String> {

    List<TaskSubmission> findByUser(User user);

    List<TaskSubmission> findByTask(Task task);

    Optional<TaskSubmission> findByTaskAndUser(Task task, User user);

    boolean existsByTaskAndUser(Task task, User user);

    List<TaskSubmission> findByStatus(SubmissionStatus status);

    @Query("SELECT ts FROM TaskSubmission ts WHERE ts.task.training.id = :trainingId")
    List<TaskSubmission> findByTrainingId(@Param("trainingId") String trainingId);

    @Query("SELECT COUNT(ts) FROM TaskSubmission ts WHERE ts.user = :user AND ts.status = :status")
    long countByUserAndStatus(@Param("user") User user, @Param("status") SubmissionStatus status);

    @Query("SELECT COUNT(ts) FROM TaskSubmission ts WHERE ts.status = :status")
    long countByStatus(@Param("status") SubmissionStatus status);
}
