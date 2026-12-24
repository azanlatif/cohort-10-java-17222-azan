package com.tenpearls.contactmanagement.controller;

import com.tenpearls.contactmanagement.model.Contact;
import com.tenpearls.contactmanagement.model.ContactEmail;
import com.tenpearls.contactmanagement.model.ContactPhone;
import com.tenpearls.contactmanagement.model.User;
import com.tenpearls.contactmanagement.services.ContactService;
import com.tenpearls.contactmanagement.services.UserService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Slf4j
@RestController
@RequestMapping("/api/contact")
@CrossOrigin(origins = "${VITE_REACT_URL:http://localhost:5173}")
public class ContactsController {

    private static final int MAX_PAGE_SIZE = 100;

    private final ContactService contactService;
    private final UserService userService;
    private final long maxContactsPerUser;

    public ContactsController(
            ContactService contactService,
            UserService userService,
            @Value("${contacts.max-per-user:1000}") long maxContactsPerUser) {
        this.contactService = contactService;
        this.userService = userService;
        this.maxContactsPerUser = maxContactsPerUser;
    }

    @PostMapping("/create")
    public ResponseEntity<Map<String, Object>> createContactApi(
            @RequestBody Contact contact,
            Authentication authentication) {
        Map<String, Object> response = new HashMap<>();
        try {
            if (authentication == null || authentication.getName() == null) {
                response.put("status", "error");
                response.put("message", "Unauthorized");
                return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
            }

            contact.setId(null);

            String validationError = validateAndNormalizeContact(contact);
            if (validationError != null) {
                response.put("status", "error");
                response.put("message", validationError);
                return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
            }

            Optional<User> owner = userService.getByIdentifier(authentication.getName().trim());
            if (owner.isEmpty()) {
                response.put("status", "error");
                response.put("message", "User not found");
                return new ResponseEntity<>(response, HttpStatus.NOT_FOUND);
            }
            contact.setUser(owner.get());

            if (contactService.countByUserId(owner.get().getId()) >= maxContactsPerUser) {
                response.put("status", "error");
                response.put("message", "Contact limit reached");
                return new ResponseEntity<>(response, HttpStatus.TOO_MANY_REQUESTS);
            }

            // Check if phone number already exists for this user
            if (contactService.findByUserIdAndPhone(owner.get().getId(), contact.getPhone()).isPresent()) {
                response.put("status", "error");
                response.put("message", "Phone number is already saved");
                return new ResponseEntity<>(response, HttpStatus.CONFLICT);
            }

            // Save contact
            Contact savedContact = contactService.createContact(contact);
            response.put("status", "success");
            response.put("message", "Contact saved successfully");
            response.put("contact", savedContact);
            return new ResponseEntity<>(response, HttpStatus.CREATED);

        } catch (DataIntegrityViolationException e) {
            response.put("status", "error");
            response.put("message", "Phone number is already saved");
            return new ResponseEntity<>(response, HttpStatus.CONFLICT);
        } catch (Exception e) {
            log.error("Saving contact failed", e);
            response.put("status", "error");
            response.put("message", "Saving contact failed");
            return new ResponseEntity<>(response, HttpStatus.INTERNAL_SERVER_ERROR);
        }

    }

    @PutMapping("/update/{id}")
    public ResponseEntity<Map<String, Object>> updateContactApi(
            @PathVariable Long id,
            @RequestBody Contact updatedContact,
            Authentication authentication) {
        Map<String, Object> response = new HashMap<>();
        try {
            if (authentication == null || authentication.getName() == null) {
                response.put("status", "error");
                response.put("message", "Unauthorized");
                return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
            }

            String validationError = validateAndNormalizeContact(updatedContact);
            if (validationError != null) {
                response.put("status", "error");
                response.put("message", validationError);
                return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
            }

            Optional<User> owner = userService.getByIdentifier(authentication.getName().trim());
            if (owner.isEmpty()) {
                response.put("status", "error");
                response.put("message", "User not found");
                return new ResponseEntity<>(response, HttpStatus.NOT_FOUND);
            }

            Optional<Contact> existingOpt = contactService.findByIdAndUserId(id, owner.get().getId());
            if (existingOpt.isEmpty()) {
                response.put("status", "error");
                response.put("message", "Contact not found");
                return new ResponseEntity<>(response, HttpStatus.NOT_FOUND);
            }

            Contact existing = existingOpt.get();

            // Check if phone number already belongs to another contact of this user
            Optional<Contact> duplicate = contactService.findByUserIdAndPhone(owner.get().getId(), updatedContact.getPhone());
            if (duplicate.isPresent() && !duplicate.get().getId().equals(existing.getId())) {
                response.put("status", "error");
                response.put("message", "Phone number is already saved");
                return new ResponseEntity<>(response, HttpStatus.CONFLICT);
            }

            existing.setName(updatedContact.getName());
            existing.setFirstName(updatedContact.getFirstName());
            existing.setLastName(updatedContact.getLastName());
            existing.setTitle(updatedContact.getTitle());
            existing.setPhone(updatedContact.getPhone());
            existing.setEmail(updatedContact.getEmail());
            existing.setEmails(new ArrayList<>(updatedContact.getEmails()));
            existing.setPhones(new ArrayList<>(updatedContact.getPhones()));
            existing.setAddress(updatedContact.getAddress());

            Contact savedContact = contactService.updateContact(existing);
            response.put("status", "success");
            response.put("message", "Contact updated successfully");
            response.put("contact", savedContact);
            return new ResponseEntity<>(response, HttpStatus.OK);

        } catch (DataIntegrityViolationException e) {
            response.put("status", "error");
            response.put("message", "Phone number is already saved");
            return new ResponseEntity<>(response, HttpStatus.CONFLICT);
        } catch (Exception e) {
            log.error("Updating contact failed", e);
            response.put("status", "error");
            response.put("message", "Updating contact failed");
            return new ResponseEntity<>(response, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @DeleteMapping("/delete/{id}")
    public ResponseEntity<Map<String, Object>> deleteContactApi(@PathVariable Long id, Authentication authentication) {
        Map<String, Object> response = new HashMap<>();

        try {
            if (authentication == null || authentication.getName() == null) {
                response.put("status", "error");
                response.put("message", "Unauthorized");
                return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
            }

            Optional<User> owner = userService.getByIdentifier(authentication.getName().trim());
            if (owner.isEmpty()) {
                response.put("status", "error");
                response.put("message", "User not found");
                return new ResponseEntity<>(response, HttpStatus.NOT_FOUND);
            }

            Optional<Contact> existingOpt = contactService.findByIdAndUserId(id, owner.get().getId());
            if (existingOpt.isEmpty()) {
                response.put("status", "error");
                response.put("message", "Contact not found");
                return new ResponseEntity<>(response, HttpStatus.NOT_FOUND);
            }

            contactService.deleteContact(existingOpt.get());

            response.put("status", "success");
            response.put("message", "Contact deleted successfully");
            return new ResponseEntity<>(response, HttpStatus.OK);

        } catch (Exception e) {
            log.error("Deleting contact failed", e);
            response.put("status", "error");
            response.put("message", "Deleting contact failed");
            return new ResponseEntity<>(response, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @GetMapping("/getAll")
    public ResponseEntity<Map<String, Object>> getAllContactsApi(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size,
            Authentication authentication) {
        Map<String, Object> response = new HashMap<>();

        try {
            if (authentication == null || authentication.getName() == null) {
                response.put("status", "error");
                response.put("message", "Unauthorized");
                return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
            }

            if (page < 0 || size < 1 || size > MAX_PAGE_SIZE) {
                response.put("status", "error");
                response.put("message", "Invalid pagination parameters");
                return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
            }

            Optional<User> owner = userService.getByIdentifier(authentication.getName().trim());
            if (owner.isEmpty()) {
                response.put("status", "error");
                response.put("message", "User not found");
                return new ResponseEntity<>(response, HttpStatus.NOT_FOUND);
            }

            Page<Contact> contactPage = contactService.getAllContactsByUserId(
                    owner.get().getId(), PageRequest.of(page, size));
            response.put("status", "success");
            response.put("contacts", contactPage.getContent());
            response.put("page", contactPage.getNumber());
            response.put("size", contactPage.getSize());
            response.put("totalElements", contactPage.getTotalElements());
            response.put("totalPages", contactPage.getTotalPages());
            return new ResponseEntity<>(response, HttpStatus.OK);

        } catch (Exception e) {
            log.error("Fetching contacts failed", e);
            response.put("status", "error");
            response.put("message", "Fetching contacts failed");
            return new ResponseEntity<>(response, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @DeleteMapping("/delete-all")
    public ResponseEntity<Map<String, Object>> deleteAllContactsApi(Authentication authentication) {
        Map<String, Object> response = new HashMap<>();

        try {
            if (authentication == null || authentication.getName() == null) {
                response.put("status", "error");
                response.put("message", "Unauthorized");
                return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
            }

            Optional<User> owner = userService.getByIdentifier(authentication.getName().trim());
            if (owner.isEmpty()) {
                response.put("status", "error");
                response.put("message", "User not found");
                return new ResponseEntity<>(response, HttpStatus.NOT_FOUND);
            }

            int deletedCount = contactService.deleteAllContactsByUserId(owner.get().getId());
            response.put("status", "success");
            response.put("message", "All contacts deleted successfully");
            response.put("deletedCount", deletedCount);
            return new ResponseEntity<>(response, HttpStatus.OK);

        } catch (Exception e) {
            log.error("Deleting all contacts failed", e);
            response.put("status", "error");
            response.put("message", "Deleting all contacts failed");
            return new ResponseEntity<>(response, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    private String validateAndNormalizeContact(Contact contact) {
        String firstName = trimToNull(contact.getFirstName());
        String lastName = trimToNull(contact.getLastName());
        String title = trimToNull(contact.getTitle());
        String name = trimToNull(contact.getName());
        String email = trimToNull(contact.getEmail());
        String phone = trimToNull(contact.getPhone());
        String address = trimToNull(contact.getAddress());

        if (firstName != null || lastName != null) {
            name = ((firstName != null ? firstName : "") + " " + (lastName != null ? lastName : "")).trim();
        } else if (name != null) {
            int spaceIndex = name.indexOf(' ');
            if (spaceIndex > 0) {
                firstName = name.substring(0, spaceIndex).trim();
                lastName = trimToNull(name.substring(spaceIndex + 1));
            } else {
                firstName = name;
            }
        }

        List<ContactEmail> cleanEmails = new ArrayList<>();
        if (contact.getEmails() != null) {
            for (ContactEmail entry : contact.getEmails()) {
                if (entry == null) continue;
                String value = trimToNull(entry.getEmail());
                if (value == null) continue;
                String label = trimToNull(entry.getLabel());
                if (label == null) label = "Personal";
                if (label.length() > 30) return "Email label must not exceed 30 characters";
                if (value.length() > 100) return "Email must not exceed 100 characters";
                cleanEmails.add(new ContactEmail(label, value));
            }
        }
        if (cleanEmails.isEmpty() && email != null) {
            cleanEmails.add(new ContactEmail("Personal", email));
        }
        if (!cleanEmails.isEmpty()) {
            email = cleanEmails.get(0).getEmail();
        }

        List<ContactPhone> cleanPhones = new ArrayList<>();
        if (contact.getPhones() != null) {
            for (ContactPhone entry : contact.getPhones()) {
                if (entry == null) continue;
                String value = trimToNull(entry.getPhone());
                if (value == null) continue;
                String label = trimToNull(entry.getLabel());
                if (label == null) label = "Personal";
                if (label.length() > 30) return "Phone label must not exceed 30 characters";
                if (value.length() > 20) return "Phone must not exceed 20 characters";
                cleanPhones.add(new ContactPhone(label, value));
            }
        }
        if (cleanPhones.isEmpty() && phone != null) {
            cleanPhones.add(new ContactPhone("Personal", phone));
        }
        if (!cleanPhones.isEmpty()) {
            phone = cleanPhones.get(0).getPhone();
        }

        if (name == null || phone == null) {
            return "Name and phone number are required";
        }
        if (firstName != null && firstName.length() > 50) {
            return "First name must not exceed 50 characters";
        }
        if (lastName != null && lastName.length() > 50) {
            return "Last name must not exceed 50 characters";
        }
        if (title != null && title.length() > 100) {
            return "Title must not exceed 100 characters";
        }
        if (name.length() > 100) {
            return "Name must not exceed 100 characters";
        }
        if (phone.length() > 20) {
            return "Phone must not exceed 20 characters";
        }
        if (email != null && email.length() > 100) {
            return "Email must not exceed 100 characters";
        }
        if (address != null && address.length() > 255) {
            return "Address must not exceed 255 characters";
        }

        contact.setName(name);
        contact.setFirstName(firstName);
        contact.setLastName(lastName);
        contact.setTitle(title);
        contact.setEmail(email);
        contact.setPhone(phone);
        contact.setEmails(cleanEmails);
        contact.setPhones(cleanPhones);
        contact.setAddress(address);
        return null;
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

}



