package com.example.bna.repository;



import com.example.bna.model.Notification;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository extends MongoRepository<Notification, String> {
    List<Notification> findByDestinataireRoleAndLueFalse(String role);
    List<Notification> findByTarifId(String tarifId);
}