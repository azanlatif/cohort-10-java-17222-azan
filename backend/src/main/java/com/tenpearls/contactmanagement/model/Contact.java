package com.tenpearls.contactmanagement.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
        name = "contacts",
        uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "phone"})
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Contact {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        private Long id;

        @Column(nullable = false, length = 100)
        private String name;

        @Column(length = 50)
        private String firstName;

        @Column(length = 50)
        private String lastName;

        @Column(length = 100)
        private String title;

        @Column(length = 100)
        private String email;

        @Column(length = 20)
        private String phone;

        @ElementCollection(fetch = FetchType.EAGER)
        @CollectionTable(name = "contact_emails", joinColumns = @JoinColumn(name = "contact_id"))
        @Builder.Default
        private List<ContactEmail> emails = new ArrayList<>();

        @ElementCollection(fetch = FetchType.EAGER)
        @CollectionTable(name = "contact_phones", joinColumns = @JoinColumn(name = "contact_id"))
        @Builder.Default
        private List<ContactPhone> phones = new ArrayList<>();

        @Column(length = 255)
        private String address;

        @CreationTimestamp
        @Column(updatable = false)
        private LocalDateTime createdAt;

        @UpdateTimestamp
        private LocalDateTime updatedAt;

        @JsonIgnore
        @ManyToOne(fetch = FetchType.LAZY, optional = false)
        @JoinColumn(name = "user_id", nullable = false)
        private User user;

        public Long getUserId() {
                return user != null ? user.getId() : null;
        }

}
