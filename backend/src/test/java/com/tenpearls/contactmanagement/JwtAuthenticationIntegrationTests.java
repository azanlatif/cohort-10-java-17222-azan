package com.tenpearls.contactmanagement;

import com.jayway.jsonpath.JsonPath;
import com.tenpearls.contactmanagement.repository.ContactsRepository;
import com.tenpearls.contactmanagement.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class JwtAuthenticationIntegrationTests {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private ContactsRepository contactsRepository;

    @Autowired
    private UserRepository userRepository;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(springSecurity())
                .build();
        contactsRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void healthEndpointIsPublic() throws Exception {
        mockMvc.perform(get("/user/health"))
                .andExpect(status().isOk());
    }

    @Test
    void protectedEndpointRejectsMissingAndInvalidTokens() throws Exception {
        String payload = """
                {"currentPassword":"oldPassword123","password":"newPassword123"}
                """;

        mockMvc.perform(put("/user/update-pwd")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(put("/user/update-pwd")
                        .header("Authorization", "Bearer invalid.jwt.token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void loginReturnsJwtAndAllowsProtectedEndpointAccess() throws Exception {
        String registerPayload = """
                {"name":"Azan","email":"azan@example.com","password":"password123"}
                """;
        mockMvc.perform(post("/user/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerPayload))
                .andExpect(status().isCreated());

        String loginPayload = """
                {"email":"azan@example.com","password":"password123"}
                """;
        MvcResult loginResult = mockMvc.perform(post("/user/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("success"))
                .andExpect(jsonPath("$.token").isString())
                .andReturn();

        String token = JsonPath.read(loginResult.getResponse().getContentAsString(), "$.token");
        assertNotNull(token);
        assertFalse(token.isBlank());

        mockMvc.perform(get("/user/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("success"))
                .andExpect(jsonPath("$.user.name").value("Azan"))
                .andExpect(jsonPath("$.user.email").value("azan@example.com"));

        String updatePwdPayload = """
                {"currentPassword":"password123","password":"newPassword456"}
                """;
        mockMvc.perform(put("/user/update-pwd")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updatePwdPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("success"));

        // Old token must be revoked after password change
        mockMvc.perform(get("/user/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/contact/getAll")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());

        // Verify login works with the updated password and new token works
        String updatedLoginPayload = """
                {"email":"azan@example.com","password":"newPassword456"}
                """;
        MvcResult newLoginResult = mockMvc.perform(post("/user/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updatedLoginPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isString())
                .andReturn();

        String newToken = JsonPath.read(newLoginResult.getResponse().getContentAsString(), "$.token");
        mockMvc.perform(get("/user/me")
                        .header("Authorization", "Bearer " + newToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("success"));
    }

    @Test
    void createContactValidatesAndTrimsAddressAndGetAllPaginates() throws Exception {
        String registerPayload = """
                {"name":"Azan","email":"contacts@example.com","password":"password123"}
                """;
        mockMvc.perform(post("/user/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerPayload))
                .andExpect(status().isCreated());

        MvcResult loginResult = mockMvc.perform(post("/user/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"contacts@example.com","password":"password123"}
                                """))
                .andExpect(status().isOk())
                .andReturn();

        String token = JsonPath.read(loginResult.getResponse().getContentAsString(), "$.token");

        // Rejects address > 255 characters
        String tooLongAddress = "a".repeat(256);
        mockMvc.perform(post("/api/contact/create")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Too Long","phone":"111111","address":"%s"}
                                """.formatted(tooLongAddress)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Address must not exceed 255 characters"));

        // Preserves null address
        mockMvc.perform(post("/api/contact/create")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"No Address","phone":"222222"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.contact.address").doesNotExist());

        // Trims address and allows exactly 255 characters
        String exactAddress = "b".repeat(255);
        mockMvc.perform(post("/api/contact/create")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Exact Address","phone":"333333","address":"  %s  "}
                                """.formatted(exactAddress)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.contact.address").value(exactAddress));

        // Pagination bounds and metadata
        mockMvc.perform(get("/api/contact/getAll?page=0&size=1")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contacts.length()").value(1))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(1))
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.totalPages").value(2));

        mockMvc.perform(get("/api/contact/getAll?page=0&size=101")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());
    }

    @Test
    void registerAndLoginWithPhoneNumberWorksForProfileAndContacts() throws Exception {
        mockMvc.perform(post("/user/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Phone User","phone":"+923001234567","password":"password123"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.phone").value("+923001234567"));

        MvcResult loginResult = mockMvc.perform(post("/user/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"phone":"+923001234567","password":"password123"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isString())
                .andExpect(jsonPath("$.user.phone").value("+923001234567"))
                .andReturn();

        String token = JsonPath.read(loginResult.getResponse().getContentAsString(), "$.token");

        mockMvc.perform(get("/user/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.name").value("Phone User"))
                .andExpect(jsonPath("$.user.phone").value("+923001234567"));

        mockMvc.perform(post("/api/contact/create")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Saved Friend","phone":"03009998888"}
                                """))
                .andExpect(status().isCreated());
    }
}
