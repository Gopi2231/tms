package com.example.tms.repository;

import com.example.tms.entity.Performance;
import com.example.tms.entity.Training;
import com.example.tms.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PerformanceRepository extends JpaRepository<Performance, String> {

    List<Performance> findByUser(User user);

    List<Performance> findByTraining(Training training);

    Optional<Performance> findByUserAndTraining(User user, Training training);

    boolean existsByUserAndTraining(User user, Training training);
}
