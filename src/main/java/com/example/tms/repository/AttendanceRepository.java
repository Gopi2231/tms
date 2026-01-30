package com.example.tms.repository;

import com.example.tms.entity.Attendance;
import com.example.tms.entity.AttendanceStatus;
import com.example.tms.entity.Training;
import com.example.tms.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, String> {

    List<Attendance> findByUser(User user);

    List<Attendance> findByTraining(Training training);

    List<Attendance> findByUserAndTraining(User user, Training training);

    Optional<Attendance> findByUserAndTrainingAndDate(User user, Training training, LocalDate date);

    boolean existsByUserAndTrainingAndDate(User user, Training training, LocalDate date);

    @Query("SELECT COUNT(a) FROM Attendance a WHERE a.user = :user AND a.training = :training AND a.status = :status")
    long countByUserAndTrainingAndStatus(@Param("user") User user,
            @Param("training") Training training,
            @Param("status") AttendanceStatus status);

    @Query("SELECT COUNT(a) FROM Attendance a WHERE a.user = :user AND a.training = :training")
    long countByUserAndTraining(@Param("user") User user, @Param("training") Training training);

    List<Attendance> findByTrainingAndDate(Training training, LocalDate date);
}
