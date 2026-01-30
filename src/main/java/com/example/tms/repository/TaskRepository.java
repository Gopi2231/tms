package com.example.tms.repository;

import com.example.tms.entity.Task;
import com.example.tms.entity.Training;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface TaskRepository extends JpaRepository<Task, String> {

    List<Task> findByTraining(Training training);

    List<Task> findByTrainingId(String trainingId);

    List<Task> findByDeadlineBefore(LocalDate date);

    List<Task> findByDeadlineAfter(LocalDate date);

    @Query("SELECT t FROM Task t WHERE t.training IN :trainings")
    List<Task> findByTrainings(@Param("trainings") List<Training> trainings);

    @Query("SELECT COUNT(t) FROM Task t WHERE t.training = :training")
    long countByTraining(@Param("training") Training training);
}
