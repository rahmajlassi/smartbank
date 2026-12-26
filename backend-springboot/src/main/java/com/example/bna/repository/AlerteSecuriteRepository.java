package com.example.bna.repository;


import com.example.bna.model.AlerteSecurite;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface AlerteSecuriteRepository extends MongoRepository<AlerteSecurite, String> {
    List<AlerteSecurite> findAllByOrderByDateDetectionDesc();
}