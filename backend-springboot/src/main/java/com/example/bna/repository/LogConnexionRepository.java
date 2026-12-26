package com.example.bna.repository;



import com.example.bna.model.LogConnexion;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface LogConnexionRepository extends MongoRepository<LogConnexion, String> {
    List<LogConnexion> findTop20ByEmailOrderByDateHeureDesc(String email);
}
