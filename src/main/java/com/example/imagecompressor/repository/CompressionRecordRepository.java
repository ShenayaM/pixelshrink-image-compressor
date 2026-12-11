package com.example.imagecompressor.repository;

import com.example.imagecompressor.entity.CompressionRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CompressionRecordRepository extends JpaRepository<CompressionRecord, Long> {
    List<CompressionRecord> findTop10ByOrderByCreatedAtDesc();
}