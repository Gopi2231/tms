package com.example.tms.repository;

import com.example.tms.entity.Training;
import com.example.tms.entity.TrainingMaterial;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TrainingMaterialRepository extends JpaRepository<TrainingMaterial, String> {

    List<TrainingMaterial> findByTraining(Training training);

    List<TrainingMaterial> findByTrainingId(String trainingId);

    void deleteByTraining(Training training);
}
